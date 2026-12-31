export class TabletopDiagnostics {
  /** 
   * Automatically move available cards until play is blocked. 
   */
  static autoPlay = false;

  /**
   * Show the game grid on the tabletop.
   * @type {boolean}
   */
  static showGrid = false;

  /**
   * Show the void areas surrounding the game grid.
   * @type {boolean}
   */
  static showVoids = false;

  /**
   * Show all browser window dimensions.
   * @type {boolean}
   */
  static showWindowMetrics = false;

  /**
   * Show where ads will appear on the tabletop.
   * @type {boolean}
   */
  static showAdSpots = false; // NOTE: Fix Unit tests fail when true.
}

export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export function toOdd(calculated) {
  return calculated % 2 === 0 ? calculated + 1 : calculated;
}

/**
 * This is a utility function that removes the first occurrence of an item from a list.
 * If the item is not found, the list remains unchanged.
 * @param {*} list The list from which to remove the item.
 * @param {*} item The item to remove.
 */
export function removeFromList(list, item) {
  const index = list.indexOf(item);
  if (index > -1) {
    list.splice(index, 1);
  }
}

class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  toString() {
    return `Point(${this.x}, ${this.y})`;
  }

  add(other) {
    return new Point(this.x + other.x, this.y + other.y);
  }

  subtract(other) {
    return new Point(this.x - other.x, this.y - other.y);
  }

  multiply(scalar) {
    return new Point(this.x * scalar, this.y * scalar);
  }

  get magnitude() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  distanceTo(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  squaredDistanceTo(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return dx * dx + dy * dy;
  }

  equals(other) {
    return other instanceof Point && this.x === other.x && this.y === other.y;
  }
}

class Rectangle {
  constructor(left, top, width, height) {
    this.left = left;
    this.top = top;
    this.width = width < 0 ? 0 : width;
    this.height = height < 0 ? 0 : height;
  }

  /**
   * Creates a rectangle that contains all points in [points].
   */
  static fromPoints(a, b) {
    const left = Math.min(a.x, b.x);
    const width = Math.max(a.x, b.x) - left;
    const top = Math.min(a.y, b.y);
    const height = Math.max(a.y, b.y) - top;
    return new Rectangle(left, top, width, height);
  }

  get right() {
    return this.left + this.width;
  }

  get bottom() {
    return this.top + this.height;
  }

  get topLeft() {
    return new Point(this.left, this.top);
  }

  get bottomRight() {
    return new Point(this.right, this.bottom);
  }

  toString() {
    return `Rectangle(${this.left}, ${this.top}, ${this.width}, ${this.height})`;
  }

  containsPoint(another) {
    return (
      another.x >= this.left &&
      another.x <= this.right &&
      another.y >= this.top &&
      another.y <= this.bottom
    );
  }

  containsRectangle(another) {
    return (
      this.left <= another.left &&
      this.right >= another.right &&
      this.top <= another.top &&
      this.bottom >= another.bottom
    );
  }

  /**
   * Computes the intersection of this and [other].
   */
  intersection(other) {
    const x0 = Math.max(this.left, other.left);
    const x1 = Math.min(this.left + this.width, other.left + other.width);

    if (x0 <= x1) {
      const y0 = Math.max(this.top, other.top);
      const y1 = Math.min(this.top + this.height, other.top + other.height);

      if (y0 <= y1) {
        return new Rectangle(x0, y0, x1 - x0, y1 - y0);
      }
    }
    return null;
  }

  /**
   * Returns a new rectangle which completely contains `this` and [other].
   */
  boundingBox(other) {
    const left = Math.min(this.left, other.left);
    const top = Math.min(this.top, other.top);
    const right = Math.max(this.left + this.width, other.left + other.width);
    const bottom = Math.max(this.top + this.height, other.top + other.height);
    return new Rectangle(left, top, right - left, bottom - top);
  }

  intersects(other) {
    return (
      this.left <= other.left + other.width &&
      other.left <= this.left + this.width &&
      this.top <= other.top + other.height &&
      other.top <= this.top + this.height
    );
  }

  equals(other) {
    return (
      other instanceof Rectangle &&
      this.left === other.left &&
      this.top === other.top &&
      this.width === other.width &&
      this.height === other.height
    );
  }
}

export async function animateProp(prop, points, delay = 20) {
  // Lock interactions
  prop.tabletop.enabled = false;

  // Simple, readable loop over the points
  for (const nextPoint of points) {
    prop.snapToPoint(nextPoint);

    // Hard delay before moving to the next point
    await sleep(delay);
  }

  // Unlock and return
  prop.tabletop.enabled = true;
  return prop;
}

// Extension of the earlier Pixel/Geometry logic
function centerInPixelRange(length, lowerLimit, upperLimit) {
  return lowerLimit + Math.trunc((upperLimit - lowerLimit - length) / 2);
}

class PixelRectangle extends Rectangle {
  constructor(left, top, width, height) {
    super(left, top, width, height);
    // super(Math.round(left), Math.round(top), Math.round(width), Math.round(height));
    this.left = left;
    this.top = top;
    this.width = width;
    this.height = height;
  }

  get right() { return this.left + this.width; }
  get bottom() { return this.top + this.height; }

  containsPixel(pixel) {
    return (pixel.x >= this.left && pixel.x < this.right &&
      pixel.y >= this.top && pixel.y < this.bottom);
  }

  boundingBox(other) {
    let left = Math.min(this.left, other.left);
    let top = Math.min(this.top, other.top);
    let right = Math.max(this.right, other.right);
    let bottom = Math.max(this.bottom, other.bottom);
    return new PixelRectangle(left, top, right - left, bottom - top);
  }

  intersects(other) {
    return !(other.left >= this.right ||
      other.right <= this.left ||
      other.top >= this.bottom ||
      other.bottom <= this.top);
  }
}

export const Colors = {
  button: '#0099cc',
  lightText: '#dddddd',
  darkText: 'black'
};

/**
 * A game is laid out as a 2D grid of cells separated by a [gutter].
 * * The grid is [rowsRequired] high and [columnsRequired] wide.
 * Base class for GameGrid implementations.
 */
export class GameGrid {
  /**
   * The minimum size of the gutter between grid cells.
   */
  static minGutter = 3;

  constructor() {
    /**
     * This is used by the tabletop to force the grid to the top when resized.
     * The default is to center the game vertically on the tabletop.
     */
    this.anchorToTop = false;

    /**
     * Gets the size of the gutter between cells.
     */
    this._gutter = GameGrid.minGutter;
  }

  /**
   * Gets the number of rows required.
   */
  get rowsRequired() {
    return 4;
  }

  /**
   * Gets the number of columns required.
   */
  get columnsRequired() {
    return 6;
  }

  get gutter() {
    return this._gutter;
  }
  set gutter(value) {
    this._gutter = value < GameGrid.minGutter ? GameGrid.minGutter : value;
  }

  /**
   * Gets the width of a grid cell.
   * Derived classes must implement this.
   */
  get cellWidth() {
    throw new Error("GameGrid.cellWidth not implemented");
  }

  /**
   * Gets the height of a grid cell.
   * Derived classes must implement this.
   */
  get cellHeight() {
    throw new Error("GameGrid.cellHeight not implemented");
  }

  /**
   * Gets the total width of the grid.
   */
  get width() {
    return _getSpanOf(this.columnsRequired, this.cellWidth, this.gutter);
  }

  /**
   * Gets the total height of the grid.
   */
  get height() {
    return _getSpanOf(this.rowsRequired, this.cellHeight, this.gutter);
  }

  /**
   * Returns the extent of [n] rows in the grid.
   * @param {number} n
   */
  getRowExtent(n) {
    return _getSpanOf(n, this.cellHeight, this.gutter);
  }

  /**
   * Returns the offset to the [nth] row from the top edge of the grid.
   * @param {number} nth
   */
  getRowOffset(nth) {
    return _getSpanOffset(nth - 1, this.cellHeight, this.gutter);
  }

  /**
   * Returns the extent of [n] columns in the grid.
   * @param {number} n
   */
  getColumnExtent(n) {
    return _getSpanOf(n, this.cellWidth, this.gutter);
  }

  /**
   * Returns the offset to the [nth] column from the left edge of the grid.
   * @param {number} nth
   */
  getColumnOffset(nth) {
    return _getSpanOffset(nth - 1, this.cellWidth, this.gutter);
  }

  get bottom() {
    return 0; // NOTE: ???
  }
}

/**
 * Compute the total span of [n] items of a given [size] with [spacing]
 * between each item.
 */
function _getSpanOf(n, length, spacing) {
  return Linear.spanOfItems(n, length, length + spacing);
}

function _getSpanOffset(index, length, spacing) {
  return (length + spacing) * index;
}

/**
 * Abstracts the browser's [window] object functionality.
 */
export class HostWindow {
  alert(message) {
    throw new Error("HostWindow.alert() not implemented");
  }

  confirm(message) {
    throw new Error("HostWindow.confirm() not implemented");
  }

  /** @returns {Promise<number>} */
  get animationFrame() {
    throw new Error("HostWindow.animationFrame not implemented");
  }

  get outerWidth() {
    throw new Error("HostWindow.outerWidth not implemented");
  }

  get outerHeight() {
    throw new Error("HostWindow.outerHeight not implemented");
  }

  get innerWidth() {
    throw new Error("HostWindow.innerWidth not implemented");
  }

  get innerHeight() {
    throw new Error("HostWindow.innerHeight not implemented");
  }
}

/**
 * Abstracts the browser's [document] object functionality.
 */
export class HostDocument {
  createElement(tagName) {
    throw new Error("HostDocument.createElement() not implemented");
  }

  getElementById(id) {
    throw new Error("HostDocument.getElementById() not implemented");
  }
}

/**
 * Abstracts the hosting app functionality.
 */
export class Host {
  /**
   * Gets a [window] object for the host app.
   * Sub-classes must override this to return a [HostWindow] object.
   */
  get window() {
    throw new Error("Host.window not implemented");
  }

  /**
   * Gets a [HostWindow] object for the host app.
   */
  get hostWindow() {
    throw new Error("Host.hostWindow not implemented");
  }

  /**
   * Gets a [document] object for the host app.
   * Sub-classes must override this to return a [Document] object.
   */
  get document() {
    throw new Error("Host.document not implemented");
  }

  /**
   * Gets a [HostDocument] object for the host app.
   */
  get hostDocument() {
    throw new Error("Host.hostDocument not implemented");
  }
}

class MutableRectangle extends Rectangle {
  constructor(left, top, width, height) {
    super(left, top, width, height);
  }

  set left(value) {
    this._left = value;
  }
  get left() {
    return this._left;
  }

  set top(value) {
    this._top = value;
  }
  get top() {
    return this._top;
  }

  set width(value) {
    this._width = value < 0 ? 0 : value;
  }
  get width() {
    return this._width;
  }

  set height(value) {
    this._height = value < 0 ? 0 : value;
  }
  get height() {
    return this._height;
  }
}

/**
 * Pixel specific implementations from the original snippet
 */
class Pixel extends Point {
  constructor(x, y) {
    super(Math.round(x), Math.round(y));
  }
}

class MutablePixelRectangle extends MutableRectangle {
  static empty() {
    return new MutablePixelRectangle(0, 0, 0, 0);
  }

  constructor(left, top, width, height) {
    super(left, top, width, height);
  }

  containsPixel(pixel) {
    // console.assert(this.width > 0, "Width must be greater than 0");
    // console.assert(this.height > 0, "Height must be greater than 0");

    return new PixelRectangle(
      this.left,
      this.top,
      this.width - 1,
      this.height - 1
    ).containsPoint(pixel);
  }

  toRectangle() {
    return new Rectangle(this.left, this.top, this.width, this.height);
  }

  toPixelRectangle() {
    return new PixelRectangle(this.left, this.top, this.width, this.height);
  }

  set right(value) {
    this.width = value - this.left;
  }
  get right() {
    return this.left + this.width;
  }

  set bottom(value) {
    this.height = value - this.top;
  }
  get bottom() {
    return this.top + this.height;
  }
}

export {
  Point, Rectangle, MutableRectangle,
  Pixel, PixelRectangle, MutablePixelRectangle
};

export const Placement = {
  calculated: 'calculated',

  // Tabletop relative placement.
  topLeft: 'topLeft',
  topCenter: 'topCenter',
  topRight: 'topRight',
  middleLeft: 'middleLeft',
  middleCenter: 'middleCenter',
  middleRight: 'middleRight',
  bottomLeft: 'bottomLeft',
  bottomCenter: 'bottomCenter',
  bottomRight: 'bottomRight',

  // Game grid relative placement.
  gameTopLeft: 'gameTopLeft',
  gameTopCenter: 'gameTopCenter',
  gameTopRight: 'gameTopRight',
  gameMiddleLeft: 'gameMiddleLeft',
  gameMiddleCenter: 'gameMiddleCenter',
  gameMiddleRight: 'gameMiddleRight',
  gameBottomLeft: 'gameBottomLeft',
  gameBottomCenter: 'gameBottomCenter',
  gameBottomRight: 'gameBottomRight',

  /// Placed in a game grid cell defined by [gridRow] and [gridCol].
  gameGrid: 'gameGrid',

  // Calculated as a percentage from the origin point.
  gamePercent: 'gamePercent',
};

/**
 * Implements the base functionality for all tabletop props.
 */
export class Prop {
  /**
   * Creates a prop with an optional initial [width] and [height] (in pixels).
   */
  constructor(tabletop, {
    width = 0, height = 0,
    placement = Placement.calculated
  } = {}) {
    // console.assert(tabletop != null, "Tabletop cannot be null");
    if (width < 0 || height < 0) throw new Error("Width and height must be non-negative");

    /** A reference to the tabletop this prop is placed on. Cannot be null. */
    this.tabletop = tabletop;
    this._width = width;
    this._height = height;
    this.placement = placement;

    this.name = "";
    this.hoverTip = "";
    this.badges = []; // NOTE: read-only?
    this.children = []; // NOTE: read-only?

    /** The prop layer that currently contains this instance. */
    this.layer = [];
    /** A prop can be "owned" by another prop (default is null, no owner). */
    this.owner = null;
    /** Indicates the ordinal position of this instance. */
    this.ordinal = 1;

    this._isVisible = true;
    this.brightness = 1.0;
    /** The seat this prop is facing towards (determines orientation when rendering). */
    this.facing = Seat.south;
    /** Set this to true to temporarily disable all refresh operations for this prop. */
    this.updating = false;
    this.isDraggable = false;
    this._isEnabled = false;
    this.placement = Placement.calculated;

    /** Holds the current anchor point of this prop on the tabletop. */
    this._anchor = new Pixel(0, 0);
    this._cachedExtent = null;
  }

  get gridRow() {
    return 1;
  }

  get gridCol() {
    return 1;
  }

  get isEnabled() {
    return this._isEnabled;
  }
  set isEnabled(value) {
    this._isEnabled = value;
  }

  /** Sub-classes should call this base class when overriding. */
  onTabletopResized(w, h) {
    this._width = this.getWidth(w);
    this._height = this.getHeight(h);
    this.anchor = this.getAnchor(this.tabletop);
  }

  /** A shortcut to the host of the tabletop. */
  get host() {
    return this.tabletop.host;
  }

  /** 
   * A shortcut to the game this prop is part of.
   */
  get game() {
    return this.tabletop.game;
  }

  /** Gets the zero-based index of this instance. */
  get index() {
    return this.ordinal - 1;
  }

  /** Gets the current width of the prop. */
  get width() {
    return this._width;
  }

  /** Gets the current height of the prop. */
  get height() {
    return this._height;
  }

  /** Shows or hides the [Prop] based on the given boolean [value]. */
  set visible(value) {
    value ? this.show() : this.hide();
  }

  get isVisible() {
    return this._isVisible;
  }

  brighten() {
    this.brightness = 1.0;
    this.refresh();
  }

  /** Dim this prop by the given [percent] (0.0 to 1.0). */
  dim(percent = 0.75) {
    this.brightness = 1 - percent;
    this.refresh();
  }

  get isDimmed() {
    return this.brightness < 1.0;
  }

  /** Returns true if this prop is currently being dragged. */
  get isDragging() {
    return DragState.isActive && (DragState.prop === this);
  }

  /** The prop that is the source of the current drag operation, or null */
  get dragSource() {
    return DragState.source;
  }

  /** Sets the offset within the source where the drag started. */
  set dragSourceOffset(value) {
    DragState.sourceOffset = value;
  }

  /** Sets the anchor X member to the given [value]. */
  set anchorX(value) {
    this.anchor = new Pixel(value, this.anchor.y);
  }

  /** Sets the anchor Y member to the given [value]. */
  set anchorY(value) {
    this.anchor = new Pixel(this.anchor.x, value);
  }

  /** Gets the current anchor point of this prop. */
  get anchor() {
    return this._anchor;
  }

  /** Sets the current anchor point of this prop. */
  set anchor(value) {
    this._anchor = value;
    this.onAnchorChanged();
  }

  /** Invoked when the anchor point changes. */
  onAnchorChanged() { }

  /** Returns the anchor point based on the [metrics] properties. */
  getAnchor(metrics) {
    return new Pixel(this.getAnchorX(this.placement), this.getAnchorY(this.placement));
  }

  /** Gets the cached extent if available, otherwise computes it. */
  get extent() {
    return this._cachedExtent ?? this.computeExtent();
  }

  get top() { return this.extent.top; }
  get bottom() { return this.extent.bottom; }
  get left() { return this.extent.left; }
  get right() { return this.extent.right; }

  /** Gets the top-left corner of the prop. */
  get topLeft() {
    return new Pixel(this.left, this.top);
  }

  /** Gets the center point of the prop. */
  get center() {
    return new Point(this.left + this.width / 2, this.top + this.height / 2);
  }

  /** Returns true if this prop is "covered" by another prop above it. */
  get isCovered() {
    // NOTE: Port CardPile.covered down to this level.
    return false;
  }

  /** Add a [badge] to this prop. */
  addBadge(badge, where = Placement.middleCenter) {
    badge.placement = where;
    this.badges.push(badge);
    this.tabletop.addProp(badge, { layer: this.layer });
    return badge;
  }

  /** Remove all badges attached to this prop. */
  removeBadges() {
    for (let badge of this.badges) {
      badge.hide();
      removeFromList(this.layer, badge);
      removeFromList(this.tabletop.handLayer, badge);
    }
    this.badges = [];
  }

  /** Hide this prop. */
  hide() {
    // NOTE:
    this.onHiding();
    this._isVisible = false;
    this.refresh();
    this.onHidden();
  }

  /** Invoked immediately before hiding this prop. */
  onHiding() {
    for (let badge of this.badges) {
      badge.hide();
    }
  }

  /** Invoked immediately after hiding this prop. */
  onHidden() { }

  /** Show this prop. */
  show() {
    // NOTE:
    this.onShowing();
    this._isVisible = true;
    this.refresh();
    this.onShown();
  }

  /** Invoked immediately before showing this prop. */
  onShowing() { }

  /** Invoked immediately after showing this prop. */
  onShown() {
    for (let badge of this.badges) {
      badge.anchor = badge.getAnchor(this.tabletop);
      if (badge.isOn) badge.show();
    }
  }

  enable() {
    if (!this.isEnabled) { // NOTE: should be _isEnabled ???
      this.isEnabled = true; // NOTE: should be _isEnabled ???
      this.onEnabled();
    }
  }

  onEnabled() { }

  disable() {
    if (this.isEnabled) { // NOTE: should be _isEnabled ???
      this.isEnabled = false; // NOTE: should be _isEnabled ???
      this.onDisabled();
    }
  }

  onDisabled() { }

  /** Returns the width of this prop for the given [tableWidth]. */
  getWidth(tableWidth) {
    return this.width;
  }

  /** Returns the height of this prop for the given [tableHeight]. */
  getHeight(tableHeight) {
    return this.height;
  }

  getAnchorX(where) {
    switch (where) {
      case Placement.topLeft:
      case Placement.middleLeft:
      case Placement.bottomLeft:
        return this.tabletop.edgeMargin;

      case Placement.topCenter:
      case Placement.middleCenter:
      case Placement.bottomCenter:
        return this.#centerInPixelRange(this.width, 0, this.tabletop.width);

      case Placement.topRight:
      case Placement.middleRight:
      case Placement.bottomRight:
        return this.tabletop.width - this.tabletop.edgeMargin - this.width;

      case Placement.gameTopLeft:
      case Placement.gameMiddleLeft:
      case Placement.gameBottomLeft:
        return this.tabletop.left;

      case Placement.gameTopCenter:
      case Placement.gameMiddleCenter:
      case Placement.gameBottomCenter:
        return this.#centerInPixelRange(this.width, this.tabletop.left, this.tabletop.right);

      case Placement.gameTopRight:
      case Placement.gameMiddleRight:
      case Placement.gameBottomRight:
        return this.tabletop.right - this.width;

      case Placement.gameGrid:
        return this.tabletop.left + this.tabletop.game.getColumnOffset(this.gridCol);

      case Placement.gamePercent:
        throw new Error("UnimplementedError"); // NOTE: wip

      default:
        return this.anchor.x;
    }
  }

  getAnchorY(where) {
    switch (where) {
      case Placement.topLeft:
      case Placement.topCenter:
      case Placement.topRight:
        return this.tabletop.edgeMargin;

      case Placement.middleLeft:
      case Placement.middleCenter:
      case Placement.middleRight:
        return this.#centerInPixelRange(this.height, 0, this.tabletop.height);

      case Placement.bottomLeft:
      case Placement.bottomCenter:
      case Placement.bottomRight:
        return this.tabletop.height - this.tabletop.edgeMargin - this.height;

      case Placement.gameTopLeft:
      case Placement.gameTopCenter:
      case Placement.gameTopRight:
        return this.tabletop.topMargin;

      case Placement.gameMiddleLeft:
      case Placement.gameMiddleCenter:
      case Placement.gameMiddleRight:
        return this.#centerInPixelRange(this.height, 0, this.tabletop.height - this.tabletop.bottomMargin);

      case Placement.gameBottomLeft:
      case Placement.gameBottomCenter:
      case Placement.gameBottomRight:
        return this.tabletop.game.bottom - this.height;

      case Placement.gameGrid:
        return this.tabletop.top + this.tabletop.game.getRowOffset(this.gridRow);

      case Placement.gamePercent:
        throw new Error("UnimplementedError"); // NOTE:

      default:
        return this.anchor.y;
    }
  }

  acceptsDrop(prop) { return false; }

  onDropped(prop) {
    prop.owner?.onLosingCustody(prop);
    prop.owner = null;
  }

  /** Computes the minimum bounding box. */
  computeExtent() {
    let result = new Rectangle(this.anchor.x, this.anchor.y, this.width, this.height);
    for (let badge of this.badges) {
      result = badge.isOn ? result.boundingBox(badge.computeExtent()) : result;
    }
    this._cachedExtent = new PixelRectangle(result.left, result.top, result.width, result.height);
    return this._cachedExtent;
  }

  async merge(prop) {
    return true;
  }

  /** Returns true if the given [pixel] is contained within the current extent. */
  containsPixel(pixel) {
    return this.extent.containsPixel(pixel);
  }

  /** Returns true if this prop hits the given [target] rectangle. */
  hitsRectangle(target, overlap = 0.25) {
    const area = this.extent.intersection(target);
    return (area == null)
      ? false
      : ((area.width * area.height) >= (overlap * (this.width * this.height)));
  }

  intersects(rectangle) {
    // NOTE: replacing the computeExtent() call with extent property breaks badge and button repositioning
    return this.computeExtent().intersection(rectangle) != null;
  }

  isSelectableAt(offset) {
    return true;
  }

  snapTo(x, y) {
    this.hide();
    this.anchor = new Pixel(x, y);
    this.show();
  }

  snapToPoint(pixel) {
    this.snapTo(pixel.x, pixel.y);
  }

  /** Slide this prop from it's current anchor point to the [endPoint] point. */
  async slideToPoint(endPoint) {
    const start = new Pixel(this.anchor.x, this.anchor.y);
    const distance = start.distanceTo(endPoint);
    const frames = Math.min(Math.abs(Math.trunc(distance)), 12);
    const xp = endPoint.x - start.x;
    const yp = endPoint.y - start.y;

    const points = [];
    for (let p = 1; p <= frames; ++p) {
      points.push(new Pixel(
        start.x + Math.trunc(p * (xp / frames)),
        start.y + Math.trunc(p * (yp / frames))
      ));
    }
    points.push(endPoint);

    return await animateProp(this, points);
  }

  /** Invoked when the prop is placed on the tabletop. */
  onPlaced() { }

  onDoubleTapped() { }

  /** Invoked when the user presses down at prop offset `dx`,`dy`. */
  onPressed(dx, dy) {
    this.dragSourceOffset = new Pixel(dx, dy);
    return true;
  }

  /** Invoked when the user "releases" a "press". */
  onReleased(dx, dy) {
    if (!this.isDragging) {
      this.onTapped(dx, dy);
    }
  }

  async onTapped(dx, dy) {
    return true;
  }

  /** Invoked when a [child] is about to be dragged. */
  onDragStarting(child) { }

  addChild(prop) {
    prop.owner = this;
    const after = this.children.length === 0 ? this : this.children[this.children.length - 1];
    this.tabletop.addProp(prop, { after: after, layer: this.layer });
    this.children.push(prop);
    return prop;
  }

  adoptGinOnly(target) {
    this.hide(); // NOTE:
    const idx = this.layer.indexOf(this);
    if (idx > -1) this.layer.splice(idx, 1);
    target.addChild(this);
    this.owner = target;
    this.show(); // NOTE:
    return this;
  }

  /** Invoked when this prop is about to lose custody of a `prop`. */
  onLosingCustody(prop) {
    const idx = this.children.indexOf(prop);
    if (idx > -1) this.children.splice(idx, 1);
  }

  /** Refresh the display based on current state. */
  refresh() {
    if (this.updating) return;
    this.tabletop.refreshRectangle(this.computeExtent());
  }

  refreshInPlace(rectangle) {
    if (this.updating) return;
    const union = rectangle.boundingBox(this.computeExtent());
    this.tabletop.refreshRectangle(
      new PixelRectangle(union.left, union.top, union.width, union.height));
  }

  /** Render this prop in `ctx` at anchor offset `dx`,`dy`. */
  render(ctx, dx, dy) {
    // DIAGNOSTICS
    // ctx.save();
    // ctx.fillStyle = (this.layer == this.tabletop.surfaceLayer) ? 'white' : (this.layer == this.tabletop.handLayer) ? 'yellow' : 'blue';
    // ctx.strokeStyle = 'rgb(0, 255, 0)';
    // ctx.globalAlpha = 1.0;
    // // ctx.globalAlpha = (this.layer == this.tabletop.surfaceLayer) ? 0.75 : (this.layer == this.tabletop.handLayer) ? 0.5 : 0.25;
    // // let e = this.computeExtent();
    // let e = this.extent;
    // ctx.fillRect(e.left, e.top, e.width, e.height);
    // ctx.strokeRect(e.left, e.top, e.width, e.height);
    // ctx.restore();
  }

  toString() {
    return `PropBase:{Owner:${this.owner == null ? "NONE" : "YES"}>${super.toString()}`;
  }

  // This is a wip...
  //
  // WARNING: Changing field names will break backwards compatibility.
  toState() {
    return {
      wdth: this.width,
      hIt: this.height,
      plAsmnt: this.placement,
      chldrn: this.children.reduce((result, prop) => result.concat(prop.toState()), [])
    };
  }

  // Internal helper for centering
  #centerInPixelRange(dimension, min, max) {
    return Math.trunc(min + (max - min - dimension) / 2);
  }
}

/**
 * A small circular "badge" that attaches and sticks to a [Prop].
 */
export class Badge extends Prop {
  static get #readableFontHeight() {
    return Device.ppi * 2 / 11;
  }

  static get #diameter() {
    // toInt().mulDiv(3, 2) equivalent
    return Math.trunc((Math.trunc(Badge.#readableFontHeight) * 3) / 2);
  }

  /**
   * Creates a badge that is attached to the [parent] prop.
   * * @param {Tabletop} tabletop
   * @param {Prop} parent
   * @param {Object} options
   * @param {boolean} options.initiallyOn
   * @param {string} options.color
   * @param {string} options.content
   */
  constructor(tabletop, parent, { initiallyOn = false, color = 'red', content = '' } = {}) {
    super(tabletop, { width: Badge.#diameter, height: Badge.#diameter });
    this._parent = parent;
    this._color = color;
    this._content = content;
    this._onOffSwitch = initiallyOn;

    // Badges are usually not interactive themselves
    this.disable();
  }

  get parent() {
    return this._parent;
  }

  /** Returns the state of the badge's on/off switch. */
  get onOffSwitch() {
    return this.isOn;
  }

  set onOffSwitch(value) {
    this._onOffSwitch = value;
    if (value) {
      this.show();
    } else {
      this.hide();
    }
  }

  get isOn() {
    return this._onOffSwitch;
  }

  get color() {
    return this._color;
  }

  get textColor() {
    return 'white';
  }

  get content() {
    return this._content;
  }

  set content(value) {
    this._content = value;
    this.refresh();
  }

  /** Gets the number of pixels that the badge overlaps its host. */
  get _overlap() {
    return Math.trunc(this.height / 2);
  }

  get #anchorX() {
    switch (this.placement) {
      case Placement.topLeft:
      case Placement.middleLeft:
      case Placement.bottomLeft:
        return this._parent.left - Math.trunc(this.width / 2);
      case Placement.topRight:
      case Placement.middleRight:
      case Placement.bottomRight:
        return this._parent.right - Math.trunc(this.width / 2);
      default:
        return centerInPixelRange(this.width, this._parent.left, this._parent.right);
    }
  }

  get #anchorY() {
    switch (this.placement) {
      case Placement.topLeft:
      case Placement.topCenter:
      case Placement.topRight:
        return this._parent.top - this.height + this._overlap;
      case Placement.bottomLeft:
      case Placement.bottomCenter:
      case Placement.bottomRight:
        return this._parent.bottom - this._overlap;
      default:
        return centerInPixelRange(this.height, this._parent.top, this._parent.bottom);
    }
  }

  /** @override */
  get anchor() {
    return new Pixel(this.#anchorX, this.#anchorY);
  }

  set anchor(value) {
    super.anchor = value;
  }

  /** @override */
  get width() {
    return this.height;
  }

  /** @override */
  render(ctx, dx, dy) {
    // super.render(ctx, dx, dy);
    if (this.isOn) {
      Badge.#paint(this, ctx, dx, dy);
    }
  }

  static #paint(badge, ctx, dx, dy) {
    // Only paint if the badge is turned on and has content.
    if (badge.isOn && badge.content && badge.content.length > 0) {
      const cx = dx + badge.width / 2;
      const cy = dy + badge.height / 2;
      const r = badge.height / 2;

      ctx.save();

      // Draw the circular background.
      ctx.fillStyle = badge.color;
      ctx.beginPath();
      // A complete circle.
      ctx.arc(dx + r, cy, r, 0, 2 * Math.PI);
      ctx.fill();

      // Calculate a font size that scales slightly based on content length.
      // Equivalent to: badge.height * (1 - badge.content.length * 0.19)
      const fontSize = badge.height * (1 - badge.content.length * 0.19);
      ctx.font = `${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = badge.textColor;
      ctx.strokeStyle = ctx.fillStyle;

      const tm = ctx.measureText(badge.content);

      // actualBoundingBoxAscent provides precise vertical centering.
      if (tm.actualBoundingBoxAscent !== undefined && tm.actualBoundingBoxAscent !== null) {
        ctx.fillText(
          badge.content,
          cx,
          cy + tm.actualBoundingBoxAscent / 2
        );
      } else {
        // actualBoundingBoxAscent is an experimental feature and may not be 
        // available in all environments. Fallback to a percentage-based offset.
        ctx.fillText(
          badge.content,
          cx,
          cy + (badge.height * 0.32)
        );
      }
    }
  }
}

/**
 * A prop that wraps a native DOM element.
 */
export class HtmlProp extends Prop {
  /**
   * @param {Tabletop} tabletop 
   * @param {HTMLElement} element 
   */
  constructor(tabletop, element) {
    super(tabletop);
    this._element = element;
  }

  get element() {
    return this._element;
  }

  /** @override */
  show() {
    if (this._element) {
      this._element.style.display = 'block';
    }
    super.show();
  }

  /** @override */
  hide() {
    if (this._element) {
      this._element.style.display = 'none';
    }
    super.hide();
  }
}

/**
 * An HTML label that displays text.
 */
export class HtmlLabel extends HtmlProp {
  constructor(tabletop, element) {
    super(tabletop, element);
  }

  /** @returns {string} */
  get text() {
    return this._element ? this._element.innerHTML : "";
  }

  /** @param {string} value */
  set text(value) {
    if (this._element) {
      this._element.innerHTML = value;
    }
  }
}

/**
 * An HTML prop that displays a player's spoken text.
 */
export class Speaker extends HtmlLabel {
  constructor(tabletop, element) {
    super(tabletop, element);
  }

  /**
   * Sets the text with decorative quotes often used in the tabletop UI.
   * @param {string} value
   */
  set text(value) {
    super.text = `“ ${value} ”`;
  }

  /**
   * Returns the text without the decorative quotes.
   */
  get text() {
    const raw = super.text;
    return raw.replace(/^“ /, '').replace(/ ”$/, '');
  }
}

export class PlayerProp extends Prop {
  #speaker;
  #timer;

  constructor(tabletop, seat, speakerElement) {
    super(tabletop);
    this.tabletop = tabletop;
    this.seat = seat;
    this.ordinal = seat === Seat.north ? 1 : 2;
    this.disable();
    this.#speaker = new Speaker(tabletop, speakerElement);
    this.#timer = null;
  }

  get speaker() {
    return this.#speaker;
  }

  /** @override */
  getWidth(tableWidth) {
    return Math.trunc(tableWidth / 4);
  }

  /** @override */
  getHeight(tableHeight) {
    return Math.trunc(this.tabletop.height / 4);
  }

  /**
   * Makes the player "speak" the given text with an optional timeout.
   * @param {string} text what to say
   * @param {boolean} timeout in milliseconds
   */
  speak(text, timeout = true) {
    this.mute();
    VoiceRecorder.record(this.ordinal, text);
    this.speaker.text = text;
    this.speaker.show();

    if (timeout) {
      const delay = 1200 + text.length * 80;
      this.#timer = setTimeout(() => {
        this.speaker.hide();
      }, delay);
    }
  }

  /**
   * Gets what was last said.
   */
  get said() {
    if (!this.speaker.text) return "";
    return this.speaker.text
      .replace(/“ /g, '')
      .replace(/ ”/g, '');
  }

  /**
   * Mutes (hides) any current spoken text display.
   */
  mute() {
    if (this.#timer !== null) {
      clearTimeout(this.#timer);
      this.#timer = null;
    }
    this.speaker.hide();
  }
}

const centeredWithin = (value, containerValue) => (containerValue - value) / 2;

/**
 * Centers a length within a range defined by lower and upper limits.
 * @param {number} length 
 * @param {number} lowerLimit 
 * @param {number} upperLimit 
 * @returns {number}
 */
const centerInRange = (length, lowerLimit, upperLimit) =>
  lowerLimit + centeredWithin(length, upperLimit - lowerLimit);

/**
 * Linear math functions.
 */
class Linear {
  /**
   * Compute the total span of [n] items of a given [size] with [spacing]
   * between each item.
   */
  static spanOfItems(n, size, spacing) {
    return n === 0 ? 0 : spacing * (n - 1) + size;
  }

  /**
   * Compute the even spacing between [n] items of a given [size] extending
   * across the [span].
   */
  static spaceBetweenItems(n, size, span) {
    return n > 1 ? Math.trunc((span - size) / (n - 1)) : 0;
  }
}

/**
 * Seed a general purpose random number generator.
 * In JS, Math.random() is the standard. If a seeded generator is required,
 * a library like seedrandom would be needed.
 */
const random = {
  nextDouble: () => Math.random(),
  nextInt: (max) => Math.trunc(Math.random() * max),
  nextBool: () => Math.random() >= 0.5,
};

export { centerInRange, centerInPixelRange, Linear, random };

/**
 * Represents a surface for rendering and interaction, wrapping a canvas element.
 */
class Surface {
  /**
   * @param {HTMLElement} canvasElement - The underlying DOM element (usually a canvas).
   */
  constructor(canvasElement) {
    /** @private @type {HTMLElement} */
    this._canvasElement = canvasElement;
  }

  /**
   * Gets the current CSS cursor style of the surface.
   * @returns {string}
   */
  get cursor() {
    return this._canvasElement.style.cursor;
  }

  /**
   * Sets the CSS cursor style of the surface.
   * @param {string} value
   */
  set cursor(value) {
    this._canvasElement.style.cursor = value;
  }

  /**
   * Sets whether the element is draggable.
   * @param {boolean} value
   */
  set draggable(value) {
    this._canvasElement.draggable = value;
  }

  /**
   * Gets the current draggable state of the element.
   * @returns {boolean}
   */
  get draggable() {
    return this._canvasElement.draggable;
  }
}

export { Surface };

/**
 * Implements the base functionality for all button props.
 * 
 * @param {Tabletop} tabletop - The tabletop this button is placed on.
 * @param {Object} options - Configuration options for the button.
 * @param {number} [options.diameter=35] - The diameter of the button in pixels.
 * @param {string} [options.placement=Placement.middleCenter] - The placement of the button on the tabletop.
 * @param {string} [options.text=""] - The text displayed on the button, if any.
 * @param {number} [options.scale=1.0] - The scale factor for the button's text.
 */
export class ButtonBase extends Prop {
  constructor(tabletop, {
    diameter = 35,
    placement = Placement.middleCenter,
    text = "",
    scale = 1.0
  } = {}) {
    super(tabletop, { width: diameter, height: diameter });
    this.placement = placement;
    this.scale = scale;
    this._text = text;
    this.color = Colors.button;
    this.textColor = Colors.lightText;
  }

  get text() {
    return this._text;
  }

  /** @override */
  onEnabled() {
    this.refresh();
  }

  /** @override */
  onDisabled() {
    this.refresh();
  }

  /** @override */
  render(ctx, dx, dy) {
    super.render(ctx, dx, dy);
    ctx.save();

    ctx.globalAlpha = this.isPressed ? 0.75 : this.isEnabled ? 1.0 : 0.45;

    // Using height since it's a circular button (diameter)
    const cx = dx + Math.trunc(this.height / 2);
    const cy = dy + Math.trunc(this.height / 2);
    const radius = Math.trunc(this.height / 2);

    this.#renderButtonCanvas(ctx, this.color, radius, cx, cy);
    this.renderOverlay(ctx, cx, cy, radius);

    if (this.text) {
      ctx.font = `bold ${22 / Math.sqrt(this.text.length) * this.scale}pt sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.textColor;
      ctx.fillText(this.text, cx, cy);
    }

    ctx.restore();
  }

  #renderButtonCanvas(ctx, bgColor, radius, cx, cy) {
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = Colors.darkText;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.closePath();
  }

  /**
   * Derived classes should override this method to render additional
   * graphics on the button face `ctx` where `cx` and `cy` define
   * the pixel offset to the center of the button.
   * 
   * @param {CanvasRenderingContext2D} ctx - The canvas rendering context.
   * @param {number} cx - The X-coordinate of the button's center in pixels.
   * @param {number} cy - The Y-coordinate of the button's center in pixels.
   * @param {number} radius - The radius of the button in pixels.
   */
  renderOverlay(ctx, cx, cy, radius) { }
}

/**
 * A 'tappable' button that performs an action when tapped.
 */
export class TappableButton extends ButtonBase {
  constructor(tabletop, action, { text = '', placement = Placement.middleCenter, scale = 1.0 } = {}) {
    // Tabletop.touchDiameter is used for the base size
    super(tabletop, { diameter: Tabletop.touchDiameter, scale: scale, text: text, placement: placement });
    this._action = action;
    this.isPressed = false;
    this.enable();
  }

  /** @override */
  onPressed(dx, dy) {
    super.onPressed(dx, dy);
    this.isPressed = true;
    this.refresh();
    return true;
  }

  /** @override */
  onReleased(dx, dy) {
    this.isPressed = false;
    this.refresh();
    super.onReleased(dx, dy);
  }

  /** @override */
  async onTapped(dx, dy) {
    if (this.isEnabled && typeof this._action === 'function') {
      await this._action();
    }
    return true;
  }
}

/**
 * Defines game delay values in milliseconds.
 */
export class Delay {
  /**
   * Defines the pace of the game.
   */
  static #pace = 10;

  /**
   * Delay between card deals.
   */
  static get dealing() { return this.#pace * 6; }

  /**
   * Slight delay in the game action between events.
   */
  static get action() { return this.#pace * 10; }

  /**
   * Delay between game states.
   */
  static get play() { return this.#pace * 25; }

  /**
   * Delay for the player to absorb the situation.
   */
  static get pause() { return this.#pace * 50; }
}

// wip...
/** Ready for player interaction. */
const GAME_STATE_READY = 'ready'; // NOTE: wip...

let gameState = 'setup'; // 'setup' | 'ready' | 'blocked' | 'won' 

/**
 * Implements a generic game to be played out on the `tabletop`.
 * 
 * Extends `GameGrid` to provide grid-based layout for the game.
 */
export class TabletopGame extends GameGrid {
  constructor(tabletop) {
    super();
    this.tabletop = tabletop;
    this._variation = 0;
  }

  /** A shortcut to the host of the tabletop. */
  get host() {
    return this.tabletop.host;
  }

  get variationCount() {
    return 0;
  }

  get variation() {
    return this._variation;
  }

  /** Sets the current game variation. */
  setVariation(n) {
    if (n > this.variationCount) {
      this._variation = 0;
    } else {
      this._variation = n;
    }
  }

  /** Returns the display name for a specific variation. */
  variationName(n) {
    return 'Standard';
  }

  /**
   * Invoked when a game is opened on a tabletop.
   *
   * Derived classes should override this method to setup the game which
   * primarily involves adding props to the tabletop.
   */
  setup() { }

  /**
   * Starts the game after `setup` has been called.
   * 
   * Subclasses should override and call this method to implement the game start logic.
   */
  async start() { }

  /** 
   * Subclasses should override this method. 
   * */
  async deal() { }

  /**
   * This method is invoked after the `deal` is complete.
   * 
   * Subclasses should override this method to perform any post-deal actions.
   */
  async postDeal() { }

  /**
   * Returns a model representing the current game state.
   * 
   * Subclasses should override this method to return a model representing the current game state.
   */
  toModel() { }

  /**
   * Should return true if the game is over, false otherwise.
   * 
   * Subclasses must override this property to implement game-over logic.
   */
  get isGameOver() {
    return false;
  }

  gameOver(message) {
    this.tabletop.props.forEach(e => e.disable());
    let trailer = 'To start a new game, close this alert then tap the (☀) toolbar item or "refresh" your browser.';
    window.alert(`GAME OVER!  ${message}\n\n${trailer}`);
  }

  /**
   * Gets the width of the gutter between grid cells.
   *
   * Favors an odd number of pixels.
   */
  get gutter() {
    const baseGutter = super.gutter;
    const calculated = Math.trunc(Math.min(this.tabletop.width, this.tabletop.height) / 113);
    return Math.max(baseGutter, toOdd(calculated));
  }

  /** Gets the Y-coordinate of the bottom of the game grid. */
  get bottom() {
    return this.tabletop.topMargin + this.height;
  }

  /** Gets the bounding rectangle of the game grid. */
  get bounds() {
    return new PixelRectangle(
      this.tabletop.leftMargin,
      this.tabletop.topMargin,
      this.width,
      this.height
    );
  }

  /** Gets the bounding rectangle of the [nth] grid row. */
  getRowBounds(nth) {
    if (nth <= 0 || nth > this.rowsRequired) {
      throw new Error(`Invalid row index: ${nth}`);
    }
    return new PixelRectangle(
      this.tabletop.leftMargin,
      this.tabletop.topMargin + this.getRowOffset(nth),
      this.width,
      this.cellHeight
    );
  }

  /** Gets the bounding rectangle of the [nth] grid column. */
  getColumnBounds(nth) {
    if (nth <= 0 || nth > this.columnsRequired) {
      throw new Error(`Invalid column index: ${nth}`);
    }
    return new PixelRectangle(
      this.tabletop.leftMargin + this.getColumnOffset(nth),
      this.tabletop.topMargin,
      this.cellWidth,
      this.height
    );
  }

  /**
   * Gets the rectangle that bounds the cell located at the given [row]
   * and [column] numbers within the game grid.
   */
  getCellBounds(row, column) {
    if (row <= 0 || row > this.rowsRequired) {
      throw new Error(`Invalid row index: ${row}`);
    }
    if (column <= 0 || column > this.columnsRequired) {
      throw new Error(`Invalid column index: ${column}`);
    }
    return new PixelRectangle(
      this.tabletop.leftMargin + this.getColumnOffset(column),
      this.tabletop.topMargin + this.getRowOffset(row),
      this.cellWidth,
      this.cellHeight
    );
  }

  /**
   * Invoked by the tabletop when the surface size changes.
   */
  onResized(tabletop) { }
}

/** Device information. */
export class Device {
  /** Gets the pixels-per-inch. */
  static get ppi() {
    return 96;
  }
}

/** Defines the seating arrangement and the clockwise playing order. */
export const Seat = {
  north: 0,
  east: 1,
  south: 2,
  west: 3
};

/** Invokes [handler] when user taps on an empty area of the tabletop. */
export function setTabletopOnTappedHandler(handler) {
  onTappedHandler = handler;
}

export let onTappedHandler = null;

/** Delivers announcements to the table. */
export class Announcer extends HtmlLabel {
  constructor(tabletop, id) {
    super(tabletop, tabletop.host.hostDocument.getElementById(id));
  }

  announce(text) {
    this.text = text;
    this.show();
  }

  mute() {
    this.hide();
  }
}

/** Encapsulates information about the current drag operation. */
export class DragState {
  /** The source of the drag. */
  static source = null;

  /** The offset within the source where the drag started. */
  static sourceOffset = null;

  /** The prop being dragged or null. */
  static prop = null;

  /** Returns true if a drag operation is active. */
  static get isActive() {
    return this.prop !== null;
  }
}

class Tablecloth extends Prop {
  constructor(tabletop) {
    super(tabletop);
  }

  /** @override */
  getWidth(tableWidth) {
    return this.tabletop.tablecloth.width;
  }

  /** @override */
  getHeight(tableHeight) {
    return this.tabletop.tablecloth.height;
  }

  /** @override */
  render(ctx, dx, dy) {
    const canvas = ctx.canvas;
    ctx.drawImage(
      this.tabletop.tablecloth,
      -dx, -dy, canvas.width, canvas.height,
      0, 0, canvas.width, canvas.height);
  }
}

/** Base class for tabletop measurement logic. */
export class TabletopMetrics {
  /**
   * Returns true if the tabletop is currently in a portrait orientation.
   * @type {boolean}
   */
  get isPortraitMode() { throw new Error("Not Implemented"); }

  /**
   * The tabletop aspect ratio.
   * @type {number}
   */
  get aspectRatio() {
    return this.width / this.height;
  }

  /**
   * Gets the size of the unusable area around the edges of the tabletop.
   * @type {number}
   */
  get edgeMargin() {
    return Math.max(3, Math.trunc(Math.min(this.width, this.height) / 60));
  }

  get leftMargin() { throw new Error("Not Implemented"); }
  get rightMargin() { throw new Error("Not Implemented"); }
  get topMargin() { throw new Error("Not Implemented"); }
  get bottomMargin() { throw new Error("Not Implemented"); }

  /**
   * The first useable pixel offset from the left of the table edge.
   */
  get left() { return this.leftMargin; }

  /**
   * The next to last useable pixel offset from the left of the table edge.
   */
  get right() { return this.width - this.rightMargin; }

  /**
   * The first useable pixel offset from the table edge.
   */
  get top() { return this.topMargin; }

  /**
   * The next to last useable pixel offset from the top of the table edge.
   */
  get bottom() { return this.height - this.bottomMargin; }

  /**
   * The total height of the tabletop in pixels.
   */
  get height() { throw new Error("Not Implemented"); }

  /**
   * The total width of the tabletop in pixels.
   */
  get width() { throw new Error("Not Implemented"); }

  /**
   * The useable width of the tabletop surface.
   */
  get wide() { return this.right - this.left; }

  /**
   * The useable height of the tabletop surface.
   */
  get high() { return this.bottom - this.top; }
}

const tableclothUrls = [
  'https://upload.wikimedia.org/wikipedia/en/thumb/b/bd/Cloud_From_Plane_Window.jpg/1280px-Cloud_From_Plane_Window.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/blue_gas_cloud.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/dark_paisley.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/grass.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/gray_ripples.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/green_cloud.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/rgb_cloud.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/blue_ripples.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/gb_wave.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/grass_blades.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/landscape.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/red_wood_floor.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/red_wood.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/sunset.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/h/wood_floor.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/v/black_wood.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/v/brown_wood.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/v/dark_wood.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/v/pine_wood.jpg',
  'https://www.wesleysteiner.com/res/img/wallpaper/v/red_wood.jpg'
];

/**
 * Implements a [Tabletop] on an HTML canvas on which you can play out a game
 * by placing interactive [Prop]s on the tabletop.
 */
export class Tabletop extends TabletopMetrics {
  static showRightAdPillar = true;
  #state = null;

  /**
   * Pixel width to override the default width of the side pillar ads.
   *
   * Default is 0 (no override).
   */
  static adPillarWidthOverride = 0;

  // The full HTML canvas image loaded from a URL (if any).
  #tableclothImage = null;

  // The current HTML canvas image for rendering the background.
  // This may be a stretched or cropped version of the #tableclothImage 
  // depending on the aspect ratio of the tabletop.
  #tablecloth = null;

  /** Constructs a [Tabletop] on the given [surface]. */
  constructor(host, surface) {
    super();
    this._host = host;
    this._surface = surface;

    if (TabletopDiagnostics.showAdSpots) {
      this.showAdSpot('wiki_id_tabletop_ad_wide_skyscraper_left');
      this.showAdSpot('wiki_id_tabletop_ad_wide_skyscraper_right');
    }

    this._surfaceApi = new Surface(surface);
    this._surfaceApi.draggable = false;
    this._voidManager = new VoidManager(this);
    this._announcer = new Announcer(this, 'announcement');

    this.enabled = true;
    this.privateLayers = [[], [], [], []];

    this._hasTouchInterface = false;

    this._hoverMoveListener = null;
    this._mouseDownListener = null;
    this._touchMoveListener = null;
    this._mouseMoveListener = null;

    this._pointerReleaseTarget = null;
    this._cachedCursor = null;
    this._game = null;
  }

  /**
   * Diagnostics to show the location of tabletop ad spots during the
   * development cycle.
   */
  showAdSpot(id) {
    const div = this.host.document.getElementById(id);
    if (div) {
      div.style.backgroundColor = '#aaaaaa';
    }
  }

  get host() {
    return this._host;
  }

  get surface() {
    return this._surface;
  }

  get voidManager() {
    return this._voidManager;
  }

  get game() {
    return this._game;
  }

  /** Returns the available void areas surrounding the current game. */
  get voids() {
    return [
      // Left rail.
      new PixelRectangle(0, 0, this.leftMargin, this.height),
      // Right rail.
      new PixelRectangle(this.width - this.rightMargin, 0, this.rightMargin, this.height),
      // Top rail.
      new PixelRectangle(0, 0, this.width, this.topMargin),
      // Bottom rail.
      new PixelRectangle(0, this.height - this.bottomMargin, this.width, this.bottomMargin),
    ];
  }

  get announcer() {
    return this._announcer;
  }

  get surfaceLayer() {
    return this.privateLayers[0];
  }

  get handLayer() {
    return this.privateLayers[1];
  }

  get topLayer() {
    return this.privateLayers[2];
  }

  get props() {
    return [...this.surfaceLayer, ...this.handLayer, ...this.topLayer];
  }

  get dragLayer() {
    return this.privateLayers[3];
  }

  get leftMargin() {
    return this.game == null ? this.edgeMargin : this._centeredWithin(this.game.width, this.width);
  }

  get rightMargin() {
    return this.leftMargin;
  }

  get topMargin() {
    return (this.game == null || this.game.anchorToTop)
      ? this.edgeMargin
      : this._centeredWithin(this.game.height, this.height);
  }

  get bottomMargin() {
    if (this.game == null) return this.edgeMargin;
    return this.game.anchorToTop
      ? this.height - this.game.height - this.edgeMargin
      : this.topMargin;
  }

  get aspectRatio() {
    return this.width / this.height;
  }

  get isPortraitMode() {
    return this.aspectRatio <= 1.0;
  }

  /**
   * Asynchronously loads an image from a URL.
   * @param {string} url - The image source URL.
   * @returns {Promise<HTMLImageElement>} - Resolves with the loaded <img> element.
   */
  #loadImageAsync(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      // Optional: set crossOrigin if loading from a different domain/CDN (e.g., for Canvas manipulation)
      // img.crossOrigin = 'anonymous';

      img.onload = () => resolve(img);
      img.onerror = (error) => resolve(null);
      img.src = url; // Setting src triggers the asynchronous load
    });
  }

  /**
   * Open a `game` on this tabletop.
   */
  async open(game) {
    this._game = game;
    if (typeof updateTabletopAds === 'function') updateTabletopAds(this);

    const randomUrl = tableclothUrls[Math.floor(Math.random() * tableclothUrls.length)];
    this.#tableclothImage = await this.#loadImageAsync(randomUrl);
    this.addProp(new Tablecloth(this));

    game.setup();
    await game.start();

    this.surface.addEventListener('touchstart', (touchEvent) => {
      this._hasTouchInterface = true;
      if (touchEvent.touches.length === 1) {
        const targetEvent = touchEvent.touches.item(0);
        this.onPointerPressed(
          targetEvent.clientX - this.surface.parentNode.offsetLeft,
          targetEvent.clientY - this.surface.parentNode.offsetTop
        );
        touchEvent.preventDefault();
      }
    });

    const handleMouseMove = (mouseEvent) => {
      this.onPointerMoved(mouseEvent.offsetX, mouseEvent.offsetY);
    };
    this.surface.addEventListener('mousemove', handleMouseMove);
    this._hoverMoveListener = { pause: () => this.surface.removeEventListener('mousemove', handleMouseMove), resume: () => this.surface.addEventListener('mousemove', handleMouseMove), isPaused: false };

    const handleMouseDown = (mouseEvent) => {
      this.onPointerPressed(mouseEvent.offsetX, mouseEvent.offsetY);
    };
    this.surface.addEventListener('mousedown', handleMouseDown);
    this._mouseDownListener = { pause: () => this.surface.removeEventListener('mousedown', handleMouseDown), resume: () => this.surface.addEventListener('mousedown', handleMouseDown) };

    this.surface.addEventListener('dblclick', (event) => {
      this._onDoubleTapped(event.offsetX, event.offsetY);
    });

    this.#state = GAME_STATE_READY;
  }

  /**
   * Adds a `prop` to the tabletop.
   *
   * By default the `prop` is initially displayed. Set `show` to false
   * if it should be hidden.
   */
  addProp(prop, { show = true, layer = null, after = null } = {}) {
    prop.onTabletopResized(this.width, this.height); // Force positioning.
    return this.addPropAtPoint(prop, prop.anchor, { show, layer, after });
  }

  /**
   * Adds a `prop` to the tabletop at the given [pixel] point.
   */
  addPropAtPoint(prop, pixel, { show = true, layer = null, after = null } = {}) {
    return this.addPropAtXY(prop, pixel.x, pixel.y, { show, layer, after });
  }

  /**
   * Adds a `prop` to the tabletop at the given [x], [y] location.
   */
  addPropAtXY(prop, x, y, { show = true, layer = null, after = null } = {}) {
    prop.layer = layer || this.surfaceLayer;
    const i = prop.layer.indexOf(after);
    if (i === -1) {
      prop.layer.push(prop);
    } else {
      prop.layer.splice(i + 1, 0, prop);
    }
    prop.anchorX = x;
    prop.anchorY = y;
    for (const badge of prop.badges) {
      this.addProp(badge, { layer: layer });
    }
    prop.visible = show;
    prop.onPlaced();
    return prop;
  }

  get width() {
    return this.surface.width;
  }

  get height() {
    return this.surface.height;
  }

  pickUp(prop) {
    // NOTE: move to player?
    prop.owner?.onLosingCustody(prop);
    prop.owner = null;
    // -----
    // NOTE: move to general purpose transfer layer method
    const idx = prop.layer.indexOf(prop);
    if (idx > -1) prop.layer.splice(idx, 1);
    this.dragLayer.push(prop);
    prop.layer = this.dragLayer;
    // -----
    return prop;
  }

  _getActivePropAt(dx, dy) {
    const combined = this.props;
    // Find last (top-most in z-order)
    for (let i = combined.length - 1; i >= 0; i--) {
      const prop = combined[i];
      if (
        prop &&
        prop.isVisible &&
        prop.isEnabled &&
        prop.containsPixel(new Pixel(dx, dy)) &&
        prop.isSelectableAt(new Point(dx - prop.left, dy - prop.top))
      ) {
        return prop;
      }
    }
    return null;
  }

  onPointerMoved(dx, dy) {
    if (!this.enabled) return;
    const prop = this._getActivePropAt(dx, dy);
    this._surfaceApi.cursor = prop != null ? 'pointer' : 'default';
  }

  _onDoubleTapped(dx, dy) {
    if (!this.enabled) return;
    const prop = this._getActivePropAt(dx, dy);
    if (prop != null) prop.onDoubleTapped();
  }

  startDragging(prop) {
    const doDragMove = (dx, dy) => {
      const dragX = Math.min(
        Math.max(this.edgeMargin, dx - DragState.sourceOffset.x),
        this.width - this.edgeMargin - prop.width
      );
      const dragY = Math.min(
        Math.max(this.edgeMargin, dy - DragState.sourceOffset.y),
        this.height - this.edgeMargin - prop.height
      );

      if (prop.left !== dragX || prop.top !== dragY) {
        prop.snapTo(dragX, dragY);
      }
    };

    DragState.prop = prop;
    this._mouseDownListener.pause();

    const touchMoveHandler = (event) => {
      const targetEvent = event.touches.item(0);
      doDragMove(
        targetEvent.clientX - this.surface.parentNode.offsetLeft,
        targetEvent.clientY - this.surface.parentNode.offsetTop
      );
      event.preventDefault();
    };
    this.surface.addEventListener('touchmove', touchMoveHandler);
    this._touchMoveListener = { cancel: () => this.surface.removeEventListener('touchmove', touchMoveHandler) };

    this._hoverMoveListener.pause();
    this._hoverMoveListener.isPaused = true;

    const mouseMoveHandler = (event) => {
      doDragMove(
        this.host.window.pageXOffset + event.clientX - this.surface.parentNode.offsetLeft,
        this.host.window.pageYOffset + event.clientY - this.surface.parentNode.offsetTop
      );
    };
    this.surface.addEventListener('mousemove', mouseMoveHandler);
    this._mouseMoveListener = { cancel: () => this.surface.removeEventListener('mousemove', mouseMoveHandler) };

    this._surfaceApi.cursor = 'none';
  }

  /** Invoked when the user presses down at offset `dx`,`dy`. */
  onPointerPressed(dx, dy) {
    if (!this.enabled) return;
    const prop = this._getActivePropAt(dx, dy);

    if (prop != null && prop.onPressed(dx - prop.left, dy - prop.top)) {
      this.pointerReleaseTarget = prop;
      if (prop.isDraggable) {
        prop.owner.onDragStarting(prop);
        DragState.source = prop.owner;
        this.pointerReleaseTarget = prop.owner;
        this.startDragging(prop);
      }

      if (this._hasTouchInterface) {
        const handleTouchEnd = (event) => {
          const targetEvent = event.changedTouches.item(0);
          this.onPointerReleased(
            targetEvent.clientX - this.surface.parentNode.offsetLeft,
            targetEvent.clientY - this.surface.parentNode.offsetTop,
            DragState.prop
          );
        };
        this.host.window.addEventListener('touchend', handleTouchEnd, { once: true });
      } else {
        const handleMouseUp = (event) => {
          this.onPointerReleased(
            this.host.window.pageXOffset + event.clientX - this.surface.parentNode.offsetLeft,
            this.host.window.pageYOffset + event.clientY - this.surface.parentNode.offsetTop,
            DragState.prop
          );
        };
        this.host.window.addEventListener('mouseup', handleMouseUp, { once: true });
      }
    } else if (onTappedHandler != null) {
      onTappedHandler(dx, dy);
    }
  }

  get pointerReleaseTarget() {
    return this._pointerReleaseTarget;
  }

  set pointerReleaseTarget(value) {
    if (value == null) {
      if (this._cachedCursor) this._surfaceApi.cursor = this._cachedCursor;
      this._hoverMoveListener.resume();
      this._hoverMoveListener.isPaused = false;
    } else {
      this._cachedCursor = this._surfaceApi.cursor;
      this._surfaceApi.cursor = 'none';
      if (!this._hoverMoveListener.isPaused) {
        this._hoverMoveListener.pause();
        this._hoverMoveListener.isPaused = true;
      }
    }
    this._pointerReleaseTarget = value;
  }

  /** Invoked when user "releases" the pointer at the given offset. */
  onPointerReleased(dx, dy, dragee = null) {
    if (DragState.isActive) {
      this.stopDragging();
      let hit = null;
      for (let i = this.surfaceLayer.length - 1; i >= 0; i--) {
        const p = this.surfaceLayer[i];
        if (p && !p.isCovered && p.isVisible && dragee.hitsRectangle(p.extent) && p.acceptsDrop(dragee)) {
          hit = p;
          break;
        }
      }

      if (hit == null) {
        this.pointerReleaseTarget.onDropped(dragee);
      } else {
        hit.onDropped(dragee);
      }
      DragState.prop = null;
    } else {
      if (this.pointerReleaseTarget != null) {
        this.pointerReleaseTarget.onReleased(dx - this.pointerReleaseTarget.left, dy - this.pointerReleaseTarget.top);
        this.pointerReleaseTarget = null;
      } else {
        let hit = null;
        for (let i = this.surfaceLayer.length - 1; i >= 0; i--) {
          const p = this.surfaceLayer[i];
          if (p && p.isVisible && p.containsPixel(new Pixel(dx, dy))) {
            hit = p;
            break;
          }
        }
        if (hit != null) hit.onTapped(dx - hit.left, dy - hit.top);
      }
    }
  }

  stopDragging() {
    if (this._mouseMoveListener) this._mouseMoveListener.cancel();
    if (this._touchMoveListener) this._touchMoveListener.cancel();
    this._hoverMoveListener.resume();
    this._hoverMoveListener.isPaused = false;
    this._mouseDownListener.resume();
  }

  drawFallbackImage(ctx, color, textureIntensity = 75) {
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);

    // Get the pixel data to apply a texture
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Loop through pixels and apply a high-frequency noise simulation
    for (let i = 0; i < data.length; i += 4) {
      // Generate a fast pseudo-random bump factor (-textureIntensity to +textureIntensity)
      const noise = (Math.random() - 0.5) * textureIntensity;

      // Apply noise to Red, Green, and Blue channels (skipping Alpha)
      data[i] = Math.min(255, Math.max(0, data[i] + noise)); // R
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise)); // G
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise)); // B
    }

    // Put the textured pixels back onto the canvas
    ctx.putImageData(imgData, 0, 0);
  }

  /** Gets the current tablecloth canvas. */
  get tablecloth() {
    if (this.#tablecloth == null) {
      this.#tablecloth = this.host.hostDocument.createElement('canvas');
      this.#tablecloth.width = this.width;
      this.#tablecloth.height = this.height;
      const context = this.#tablecloth.getContext('2d');

      // Create a fallback image in the event the URL fails to load.
      this.drawFallbackImage(context, '#0b2e0b');

      if (this.#tableclothImage != null) {
        // If the tablecloth image is smaller than the tabletop, we center it
        // within the available space. Otherwise, we stretch it to fill the tabletop.
        const fitWd = this.width > this.#tableclothImage.width;
        const fitHt = this.height > this.#tableclothImage.height;
        context.drawImage(this.#tableclothImage,
          (fitWd) ? 0 : centerInRange(this.width, 0, this.#tableclothImage.width),
          (fitHt) ? 0 : centerInRange(this.height, 0, this.#tableclothImage.height),
          (fitWd) ? this.#tableclothImage.width : this.width,
          (fitHt) ? this.#tableclothImage.height : this.height,
          0, 0, this.width, this.height);
      }

      if (TabletopDiagnostics.showGrid) {
        context.save();
        context.translate(0.5, 0.5);
        context.lineWidth = 1;
        context.beginPath();
        context.setLineDash([2, 3]);
        context.strokeStyle = "white";

        // Center Lines
        context.moveTo(Math.trunc(this.width / 2), 0);
        context.lineTo(Math.trunc(this.width / 2), this.height);
        context.moveTo(0, Math.trunc(this.height / 2));
        context.lineTo(this.width, Math.trunc(this.height / 2));
        context.stroke();

        // Edge Margin
        context.strokeRect(this.edgeMargin, this.edgeMargin, this.width - this.edgeMargin * 2 - 1, this.height - this.edgeMargin * 2 - 1);
        context.closePath();

        if (this.game != null) {
          context.setLineDash([]);
          context.beginPath();
          context.strokeStyle = "yellow";
          context.strokeRect(this.leftMargin, this.topMargin, this.game.width - 1, this.game.height - 1);
          context.closePath();

          // Gutters
          context.fillStyle = 'DarkGray';
          context.strokeStyle = 'black';
          const rows = [];
          for (let row = 2; row <= this.game.rowsRequired; ++row) {
            rows.push(new Rectangle(
              this.leftMargin,
              this.topMargin + this.game.getRowOffset(row) - this.game.gutter,
              this.game.width - 1,
              this.game.gutter - 1
            ));
          }
          const cols = [];
          for (let col = 2; col <= this.game.columnsRequired; ++col) {
            cols.push(new Rectangle(
              this.leftMargin + this.game.getColumnOffset(col) - this.game.gutter,
              this.topMargin,
              this.game.gutter - 1,
              this.game.height - 1
            ));
          }

          rows.concat(cols).forEach(rect => {
            context.fillRect(rect.left, rect.top, rect.width, rect.height);
            context.strokeRect(rect.left, rect.top, rect.width, rect.height);
          });
        }
        context.restore();
      }

      if (TabletopDiagnostics.showVoids) {
        context.save();
        context.translate(0.5, 0.5);
        context.setLineDash([2, 3]);
        context.strokeStyle = 'black';
        context.fillStyle = 'white';
        for (const space of this.voids) {
          context.globalAlpha = 0.3;
          context.fillRect(space.left, space.top, space.width, space.height);
          context.globalAlpha = 1.0;
          context.strokeRect(space.left, space.top, space.width, space.height);
        }
        context.restore();
      }

      if (TabletopDiagnostics.showWindowMetrics) {
        const spacing = 25;
        context.save();
        context.fillStyle = '#00ff00';
        context.font = '12pt Arial';
        [0, 1].forEach(x => {
          context.textAlign = x === 0 ? 'left' : 'right';
          [0, 1].forEach(y => {
            let offset = y === 0 ? 1 : -1;
            const drawText = (txt) => {
              context.fillText(txt, x * this.width + spacing * (x === 0 ? 1 : -1), y * this.height + spacing * (y === 0 ? 1 : -1) + offset * spacing);
              offset += (y === 0 ? 1 : -1);
            };
            drawText(`window outer: ${this.host.hostWindow.outerWidth} x ${this.host.hostWindow.outerHeight}`);
            drawText(`window inner: ${this.host.window.innerWidth} x ${this.host.window.innerHeight}`);
            const vp = this.host.document.getElementById('wiki_id_viewport');
            if (vp) drawText(`viewport: ${vp.clientWidth} x ${vp.clientHeight}`);
            drawText(`tabletop: ${this.width} x ${this.height}`);
          });
        });
        context.restore();
      }
    }
    return this.#tablecloth;
  }

  /** Refreshes the entire tabletop. */
  refresh() {
    this.refreshRectangle(new PixelRectangle(0, 0, this.width, this.height));
  }

  /** Refreshes the given rectangular area of the tabletop. */
  refreshRectangle(rectangle) {
    if (rectangle.width > 0 && rectangle.height > 0) {
      this.surface.getContext('2d').drawImage(this.renderRectangle(rectangle), rectangle.left - 1, rectangle.top - 1);
    }
  }

  /**
   * Renders the given rectangular section of the tabletop and returns
   * the image as a canvas element.
   *    
    * The rectangle is expanded by 1 pixel in each direction to prevent 
    * "ghosting" while dragging on high density portable devices (i.e. Android).
    * 
    * Not sure if this is the best solution but it is a simple workaround 
    * for the issue.
    * 
    * The returned canvas is 1-pixel larger in each direction than the requested 
    * rectangle to accommodate this expansion.
   */
  renderRectangle(rectangle) {
    const canvas = this.host.hostDocument.createElement('canvas');
    canvas.width = rectangle.width + 2;
    canvas.height = rectangle.height + 2;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false; // Just in case!

    // Redraw all visible props that intersect the rectangle.
    for (const layer of this.privateLayers) {
      layer
        .filter(prop => prop && prop.isVisible && prop.intersects(rectangle))
        .forEach(prop => {
          prop.render(ctx,
            prop.extent.left - rectangle.left + 1,
            prop.extent.top - rectangle.top + 1);
        });
    }

    return canvas;
  }

  onResized(newWidth, newHeight) {
    if (this.#tablecloth &&
      (this.#tablecloth.width !== newWidth || this.#tablecloth.height !== newHeight)) {
      this.#tablecloth = null; // Force recreation of tablecloth canvas with new dimensions.
    }
    if (this.game) this.game.onResized(this);
    for (const layer of this.privateLayers) {
      for (const prop of layer) {
        if (prop) prop.onTabletopResized(newWidth, newHeight);
      }
    }
    this.refresh();
  }

  static get touchDiameter() {
    // Assuming mulDiv is implemented on Number or provided as a helper
    return Math.trunc((Device.ppi * 4) / 9);
  }

  _centeredWithin(childDim, parentDim) {
    return Math.trunc((parentDim - childDim) / 2);
  }
}

/**
 * Abstracts voice recording functionality with message history and event streams.
 */
export class VoiceRecorder {
  static #recording = false;
  static #messages = [];

  static #erasedListeners = new Set();
  static #recordedListeners = new Set();

  static get recording() {
    return this.#recording;
  }

  // NOTE: Add set recording and obsolete stop/start
  static stop() {
    this.#recording = false;
  }

  static start() {
    this.#recording = true;
  }

  static erase() {
    if (this.#messages.length > 0) {
      this.#messages = [];
      this.#notify(this.#erasedListeners, null);
    }
  }

  /**
   * Records a message if recording is active.
   * @param {number} id 
   * @param {string} text 
   */
  static record(id, text) {
    if (this.#recording) {
      const message = { id, text }; // Equivalent to Tuple2
      this.#messages.push(message);
      this.#notify(this.#recordedListeners, message);
    }
  }

  static get count() {
    return this.#messages.length;
  }

  /**
   * Peeks at a message at index i.
   * @param {number} i 
   * @returns {{id: number, text: string}}
   */
  static peek(i) {
    return this.#messages[i];
  }

  /**
   * Gets the last recorded message.
   */
  static get last() {
    return this.#messages[this.#messages.length - 1];
  }

  static onErased(callback) {
    this.#erasedListeners.add(callback);
    return () => this.#erasedListeners.delete(callback);
  }

  static onRecorded(callback) {
    this.#recordedListeners.add(callback);
    return () => this.#recordedListeners.delete(callback);
  }

  static #notify(listeners, data) {
    listeners.forEach(callback => callback(data));
  }
}

/**
 * Manages the available void areas surrounding the current game for optimized
 * ad placement and other uses (i.e. Crib board display, etc.).
 */
export class VoidManager {
  /**
   * @param {Tabletop} tabletop - The tabletop instance associated with this manager.
   */
  constructor(tabletop) {
    this.tabletop = tabletop;
  }

  /**
   * Convenient getter to access the host of the tabletop.
   * @returns {Host}
   */
  get host() {
    return this.tabletop.host;
  }
}

/**
 * Updates all tabletop ad visibility and positioning based on currently
 * available open spaces surrounding the current game.
 * NOTE: Move this logic to the host application.
 * @param {Tabletop} tabletop 
 */
export function updateTabletopAds(tabletop) {
  const doc = tabletop.host.hostDocument;
  const divLeft = doc.getElementById("wiki_id_tabletop_ad_wide_skyscraper_left");
  const divRight = doc.getElementById("wiki_id_tabletop_ad_wide_skyscraper_right");

  if (!divLeft || !divRight) return;

  // Temporarily show to measure clientWidth
  divLeft.style.display = 'block';
  divRight.style.display = 'block';
  let width = Math.max(divLeft.clientWidth, divRight.clientWidth);

  // Apply overrides from Tabletop static properties
  width = Math.max(width, Tabletop.adPillarWidthOverride || 0);

  // Update left ad pillar (if it fits)
  _updateAdPillar(tabletop, width, divLeft, false);

  // Conditionally update right ad pillar (if enabled and if it fits)
  if (Tabletop.showRightAdPillar) {
    _updateAdPillar(tabletop, width, divRight, true);
  } else {
    divRight.style.display = 'none';
  }
}

/**
 * Updates the position of an element on the tabletop using the given width.
 *
 * The div is displayed only if it fits "comfortably" within the open space
 * to the left or right of the game grid.
 * * @param {Tabletop} tabletop 
 * @param {number} width 
 * @param {HTMLElement} element 
 * @param {boolean} isRightSide 
 */
function _updateAdPillar(tabletop, width, element, isRightSide) {
  const margin = 12
  const requiredWidth = tabletop.edgeMargin + margin + width + margin;
  const requiredHeight = margin + element.clientHeight + margin;

  // Check if there is enough room horizontally and vertically
  const gameWidth = tabletop.game ? tabletop.game.width : 0;

  if (gameWidth > tabletop.width - requiredWidth * 2 || tabletop.height < requiredHeight) {
    element.style.display = 'none';
  } else {
    element.style.display = 'block';
    element.style.position = 'absolute';

    // Center the ad pillar in the available margin space
    const horizontalPos = `${Math.trunc((tabletop.leftMargin - width) / 2)}px`;

    if (isRightSide) {
      element.style.right = horizontalPos;
      element.style.left = 'auto';
    } else {
      element.style.left = horizontalPos;
      element.style.right = 'auto';
    }

    element.style.top =
      `${tabletop.topMargin + Math.round((tabletop.height - requiredHeight) / 2)}px`;
    element.style.display = 'block';
  }
}