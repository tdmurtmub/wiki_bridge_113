import { CardImageFactory } from 'https://cdn.jsdelivr.net/gh/tdmurtmub/card_image_factory_js@0.2.0/factory.min.js';

import {
  Badge,
  centerInPixelRange, Delay,
  DragState, Linear, MutablePixelRectangle,
  Pixel, PixelRectangle, Placement, Prop,
  removeFromList,
  Seat, sleep, TabletopGame
} from './tabletop/tabletop.js';

const _maxCardWidth = 501;

let _dragToken = null;

export const nullToken = 0;

export const fanned = Object.freeze(
  {
    none: { x: 0, y: 0 }, // squared pile
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  });

/**
 * Convenient shortcuts for Card Image Cache Metrics.
 */
export class CICM {
  static get width() { return CardImageCache.instance.currentWidth; }
  static get height() { return CardImageCache.instance.currentHeight; }
  static get revealFacedown() {
    return Math.trunc(CardImageFactory.getMetrics(this.width).revealFaceDown);
  }
  static get revealFanned() {
    return Math.trunc(CardImageFactory.getMetrics(this.width).revealFanned);
  }
  static get revealStacked() {
    return Math.trunc(CardImageFactory.getMetrics(this.width).revealStacked);
  }
}

/**
 * Maintains a cache of card images for a specified width (in pixels).
 */
export class CardImageCache {
  static instance;

  constructor(cardImageFactory, initialWidth) {
    this._cardImageFactory = cardImageFactory;
    this._currentWidth = 0;
    this._currentHeight = 0;
    this._faceDownImage = null;
    this._faceUpImages = new Array(52).fill(null);

    CardImageCache.instance = this;
    this.resetImageWidth(initialWidth);
  }

  get currentWidth() { return this._currentWidth; }
  get currentHeight() { return this._currentHeight; }

  resetImageWidth(width) {
    if (width <= 0) throw new Error("Assertion failed: width > 0");
    if (width === this.currentWidth) return;

    this._faceDownImage = null;
    this._faceUpImages = new Array(52).fill(null);
    this._currentWidth = width;
    this._currentHeight = CardImageFactory.getMetrics(this._currentWidth).height;
  }

  getFacedownImage() {
    return this._faceDownImage ??= this._cardImageFactory.createBackImage(this.currentWidth);
  }

  getFaceupImage(token) {
    const idx = token - 1;
    return this._faceUpImages[idx] ??= this._cardImageFactory.createFaceImage(
      this.currentWidth,
      getTokenRank(token),
      getTokenSuit(token)
    );
  }
}

export class CardCountBadge extends Badge {
  constructor(tabletop, host) {
    super(tabletop, host, { initiallyOn: true, content: '', color: 'black' });
    this._host = host;
  }

  get content() {
    return (!this._host.isEmpty && this._host.topCard.isFacedown)
      ? this._host.count.toString()
      : '';
  }
}

function _paintCardProp(prop, cache, ctx, dx, dy, { alpha = 1.0 } = {}) {
  const image = prop.isFaceup
    ? cache.getFaceupImage(prop.token)
    : cache.getFacedownImage();
  const canvas = document.createElement('canvas');
  canvas.width = CICM.width;
  canvas.height = CICM.height;
  const ctx2 = canvas.getContext('2d');

  if (prop.brightness < 1.0) {
    CardImageFactory.setImageMask(ctx2, 0, 0, image.width, image.height);
    ctx2.fillStyle = '#666666';
    ctx2.fillRect(0, 0, image.width, image.height);
    ctx2.globalAlpha = prop.brightness;
  }

  ctx2.drawImage(image, 0, 0);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(canvas, dx, dy);
  ctx.restore();
}

export class CardFootprint extends Prop {
  #gridRow;
  #gridCol;

  constructor(tabletop, {
    placement = Placement.calculated, row = 1, col = 1
  } = {}) {
    super(tabletop, { 
      width: CICM.width, height: CICM.height,
      placement
    });
    this.#gridRow = row;
    this.#gridCol = col;
    this.markerColor = '#222222';
  }

  /** @override */
  get gridRow() {
    return this.#gridRow;
  }

  /** @override */
  get gridCol() {
    return this.#gridCol;
  }

  get markerRadius() { return Math.trunc(CICM.width / 3.5); }
  getWidth(tableWidth) { return CICM.width; }
  getHeight(tableHeight) { return CICM.height; }
}

/**
 * A prop that encapsulates a single playing card.
 */
export class CardProp extends CardFootprint {
  constructor(tabletop, token, { faceup = false } = {}) {
    super(tabletop);
    this._token = token;
    this.faceup = faceup;
  }

  get token() { return this._token; }
  get rank() { return getTokenRank(this.token); }
  get suit() { return getTokenSuit(this.token); }

  get isFacedown() { return !this.faceup; }
  get isFaceup() { return this.faceup; }

  async flip() {
    this.faceup = !this.faceup;
    this.refresh();
    return this;
  }

  render(ctx, dx, dy) {
    if (this._token !== nullToken) {
      _paintCardProp(this, this.tabletop.game._cache, ctx, dx, dy);
    }
  }

  setVoid() { this._token = nullToken; }
  toString() { return `CardProp:{${tokenToString(this.token)}}>${super.toString()}`; }
}

export class CardCollection extends CardFootprint {
  static capacityDefault = 52;
  constructor(tabletop, { 
    capacity = CardCollection.capacityDefault,
    placement = Placement.calculated, row = 1, col = 1,
  } = {}) {
    super(tabletop, { placement, row, col });
    this.capacity = capacity;
    if (this.capacity <= 0) throw new Error("Assertion failed: capacity > 0");
    this.spacingX = 0;
    this.spacingY = 0;
  }

  get isDoubleClickTarget() { return false; }
  get tokens() { return this.children.map(card => card.token); }
  get cards() { return Object.freeze([...this.children]); }
  get count() { return this.children.length; }
  get isEmpty() { return this.count === 0; }

  get isEnabled() { return super.isEnabled && !this.isEmpty; }
  set isEnabled(value) { super.isEnabled = value; }

  get topCardOffset() {
    const x = this.count > 0 ? this.computeCardAnchorX(this.count) : 0;
    const y = this.count > 0 ? this.computeCardAnchorY(this.count) : 0;
    return new Pixel(x, y);
  }

  get nextCardOffset() {
    return new Pixel(this.computeCardAnchorX(this.count + 1), this.computeCardAnchorY(this.count + 1));
  }

  addCard(token, { faceup = false } = {}) {
    const card = new CardProp(this.tabletop, token, { faceup });
    this.children.push(card);
    this.children[this.children.length - 1].hide();
    this.refresh();
    this.onCardAdded();
  }

  getCardAt(nth) { return this.children[nth - 1]; }
  canDragCardAt(nth) { return this.getCardAt(nth).isFaceup; }

  canSelectCardAt(nth) {
    return (this.count > 0) && ((nth === this.count) || !!this.canDragCardAt(nth));
  }

  _getSlotIndex(index) {
    return (this.facing === Seat.north) ? (this.children.length - index - 1) : index;
  }

  getSlotDX(index) { return this._getSlotIndex(index) * this.spacingX; }
  getSlotDY(index) { return this._getSlotIndex(index) * this.spacingY; }
  computeCardAnchorX(nth) { return this.getSlotDX(nth - 1); }
  computeCardAnchorY(nth) { return this.getSlotDY(nth - 1); }
  computeCardAnchor(nth) { return new Pixel(this.computeCardAnchorX(nth), this.computeCardAnchorY(nth)); }

  adopt(child) {
    removeFromList(child.layer, child);
    this.children.push(child);
    child.layer = this.layer;
    child.owner = this;
    child.refresh();
    return child;
  }

  computeExtent() {
    let result = new MutablePixelRectangle(this.anchor.x, this.anchor.y, CICM.width, CICM.height);
    for (let i = 1; i <= this.count; ++i) {
      result.left = Math.min(result.left, this.anchor.x + this.computeCardAnchorX(i));
      result.top = Math.min(result.top, this.anchor.y + this.computeCardAnchorY(i));
      result.right = Math.max(result.right, this.anchor.x + this.computeCardAnchorX(i) + CICM.width);
      result.bottom = Math.max(result.bottom, this.anchor.y + this.computeCardAnchorY(i) + CICM.height);
    }
    return result.toPixelRectangle();
  }

  shuffle() {
    for (let i = this.children.length - 1; i > 0; i--) {
      const j = Math.trunc(Math.random() * (i + 1));
      [this.children[i], this.children[j]] = [this.children[j], this.children[i]];
    }
  }

  acceptsDrop(prop) {
    if (prop instanceof CardProp) return this.accepts(prop.token);
    if (prop instanceof CardPile) return this.accepts(prop.getCardAt(1).token);
    return false;
  }

  refreshCard(nth) { this.tabletop.refreshRectangle(this._getCardOffsetRect(nth)); }

  _getCardOffsetRect(nth) {
    return new PixelRectangle(
      this.anchor.x + this.computeCardAnchorX(nth),
      this.anchor.y + this.computeCardAnchorY(nth),
      CICM.width,
      CICM.height
    );
  }

  accepts(token) { return this.count < this.capacity; }

  _getGrabbedProp(prop) {
    this._getGrabbedPropAt(this._findPlaceHolder(), prop);
  }

  _findPlaceHolder() {
    for (let n = 1; n <= this.count; n++) {
      if (this.getCardAt(n).token === nullToken) return n;
    }
    return this.count + 1;
  }

  _getGrabbedPropAt(nth, prop) {
    const addCardAt = (nth, token) => {
      const extent = this.computeExtent();
      this.children[nth - 1] = new CardProp(this.tabletop, token);
      this.refreshInPlace(extent);
    };

    prop.snapTo(
      this.left + this.computeCardAnchorX(nth),
      this.top + this.computeCardAnchorY(nth));

    if (prop instanceof CardPile) {
      for (let i = 1; i <= prop.count; i++) {
        this.children.push(prop.cards[i - 1]);
      }
      this.onCardAdded();
    } else if (prop instanceof CardProp) {
      this.children.push(prop);
      this.onCardAdded();
    } else {
      if (nth > this.count) {
        this.dragSource._discardPlaceHolder();
        this.addCard(_dragToken, { faceup: prop.isFaceup });
      } else {
        addCardAt(nth, _dragToken);
      }
    }
    removeFromList(this.tabletop.surfaceLayer, prop);
    removeFromList(this.tabletop.handLayer, prop);
    removeFromList(this.tabletop.topLayer, prop);
    this.refresh();
  }

  onCardAdded() { }

  /**
   * Handles the event when the top card of this pile is tapped.
   * @returns {Promise<void>}
   */
  async onTopCardTapped() { }

  onTopCardFlipped() { }

  onEmptied() { }

  onDragging() { }

  onDropped(prop) {
    super.onDropped(prop);
    this._getGrabbedProp(prop);
  }

  toString() { return `CardCollection:{${this.cards}}>${super.toString()}`; }
}

/**
 * The rank build order(s) allowed.
 */
export const RankBuildOrder = {
  none: 0,
  ascending: 1 << 0,
  descending: 1 << 1
};

/**
 * The kind of suit build sequence allowed.
 */
export const SuitBuildRule = {
  none: 0,
  any: 1,
  matching: 2,
  alternatingColors: 3
};

/* The base class for all piles of cards placed on the tabletop. */
export class CardPile extends CardCollection {
  constructor(tabletop, {
    capacity = 52,
    placement = Placement.calculated, row = 1, col = 1,
    fan = fanned.none,
    rankBuildOrder = RankBuildOrder.none,
    suitBuildRule = SuitBuildRule.none
  } = {}) {
    super(tabletop, { capacity, placement, row, col });
    this.placement = placement;
    this.rankBuildOrder = rankBuildOrder;
    this.suitBuildRule = suitBuildRule;
    this.fan = fan;
    this.starterTokens = new Set();
    this._showFootprint = false;
    this._emptyHintText = null;
  }

  /** 
   * Gets the human readable rules for this prop.
   * 
   * Derived classes should override this property to build up the rules by
   * calling `addSentence`.
   */
  get rules() {
    return null;
  }

  addSentence(result, sentence) {
    return !result ? sentence : result + " " + sentence;
  }

  get showFootprint() { return this._showFootprint; }
  set showFootprint(v) { this._showFootprint = v; }

  get emptyHintText() { return this._emptyHintText; }
  set emptyHintText(v) { this._emptyHintText = v; }

  get topCard() {
    if (this.isEmpty) throw new Error('topCard: pile is empty');
    return this.children[this.children.length - 1];
  }  

  get hasAceUp() {
    return (!this.isEmpty && this.topCard.isFaceup && (getTokenRank(this.topCard.token) === TOKEN_RANK_ACE));
  }  

  accepts(token) {
    return super.accepts(token) &&
      (this.isEmpty
        ? this.starterTokens.has(token)
        : this.topCard.isFaceup && this._checkRank(token) && this._checkSuit(token));
  }

  _checkRank(token) {
    const down = (this.rankBuildOrder & RankBuildOrder.descending) !== 0;
    const up = (this.rankBuildOrder & RankBuildOrder.ascending) !== 0;
    const delta = getTokenRank(token) - getTokenRank(this.topCard.token);
    return (down && delta === -1) || (up && delta === 1);
  }

  _checkSuit(token) {
    switch (this.suitBuildRule) {
      case SuitBuildRule.matching:
        return getTokenSuit(token) === getTokenSuit(this.topCard.token);
      case SuitBuildRule.alternatingColors:
        return getTokenColor(token) !== getTokenColor(this.topCard.token);
      default:
        return true;
    }
  }

  // NOTE: this is broken! do we need ot? ONLY USED IN BRIDGE!
  transferTo(target) {
    target.onDragging();
    target._getGrabbedProp(this._grabCardsAt(1));
    removeFromList(this.tabletop.surfaceLayer, this);
  }

  _topRemoved() { }

  renderCardOverlay(ctx, dx, dy, token) {
    if (token !== nullToken) {
      const card = new CardProp(this.tabletop, token);
      card.flip(); // face up
      _paintCardProp(card, this.tabletop.game._cache,
        ctx, dx, dy, { alpha: 0.25 });
    }
  }

  flipTopCard() {
    this.topCard.flip();
    this.refresh();
    this.onTopCardFlipped();
  }

  flip() {
    this.updating = true;
    this.children.reverse();
    for (const card of this.children) {
      card.flip();
    }
    this.updating = false;
    this.refresh();
  }

  discardTopCard() {
    if (this.count > 0) this.children.pop();
    if (this.isVisible) {
      this.refreshInPlace(this.computeExtent());
    }
    if (this.isEmpty) this.onEmptied();
  }

  snapDiscard() {
    if (!this.isEmpty) {
      const extent = this.computeExtent();
      this.children = [];
      this.refreshInPlace(extent);
      this.onEmptied();
    }
  }

  removeTopCard() {
    const token = this.topCard.token;
    this.discardTopCard();
    return token;
  }

  snapTopCardToPile(target, flipIt = false) {
    const wasFaceup = this.topCard.isFaceup;
    target.addCard(this.removeTopCard(), { faceup: wasFaceup });
    if (flipIt) target.flipTopCard();
    target.onCardAdded();
  }

  async merge(prop) {
    if (!(prop instanceof CardProp)) throw new Error("Merge target must be a CardProp");
    prop.owner?.onLosingCustody(prop);
    const to = new Pixel(
      this.topLeft.x + this.nextCardOffset.x,
      this.topLeft.y + this.nextCardOffset.y);
    await prop.slideToPoint(to);

    const card = prop;
    removeFromList(prop.layer, prop);
    this.addCard(card.token, { faceup: card.isFaceup });
    return true;
  }

  _grabCardsAt(nth) {
    this.onDragging();
    this.updating = true;
    _dragToken = this.getCardAt(nth).token;
    DragState.source = this;

    const drag = new FannedPile(this.tabletop);
    const toMove = this.children.splice(nth - 1);
    drag.children = toMove;

    drag.spacingX = this.spacingX;
    drag.spacingY = this.spacingY;
    this.updating = false;
    if (this.isEmpty) this.onEmptied();

    return this.tabletop.addPropAtXY(
      drag,
      this.left + this.computeCardAnchorX(nth),
      this.top + this.computeCardAnchorY(nth),
      { layer: this.tabletop.topLayer }
    );
  }

  async slideTopCardOnto(target, flipAfter = false) {
    const point = new Pixel(
      this.topLeft.x + this.topCardOffset.x,
      this.topLeft.y + this.topCardOffset.y);
    const from = new Pixel(point.x, point.y);
    const wasFaceup = this.topCard.isFaceup;
    const cardProp = new CardProp(this.tabletop, this.removeTopCard(), { faceup: wasFaceup });
    cardProp.anchor = from;

    await target.merge(this.tabletop.addPropAtPoint(cardProp, from));
    if (flipAfter) target.flipTopCard();
    return true;
  }

  async tryTopCardToDoubleClickTargets() {
    const isMatch = (prop) => {
      return (prop instanceof CardPile) &&
        prop.isDoubleClickTarget &&
        prop.accepts(this.topCard.token);
    };

    const target = this.tabletop.surfaceLayer.findLast(isMatch);
    if (target) {
      return this.slideTopCardOnto(target);
    }
    return true;
  }

  snapToPile(target) {
    this.hide();
    target.children = this.children;
    this.children = [];
    this.show();
    target.refresh();
    this.onEmptied();
  }

  get isCovered() {
    const index = this.tabletop.surfaceLayer.indexOf(this);
    for (let i = index + 1; i < this.tabletop.surfaceLayer.length; i++) {
      const other = this.tabletop.surfaceLayer[i];
      if (other instanceof CardPile) {
        if (other.isVisible && !other.isEmpty && this.extent.intersection(other.extent)) {
          return true;
        }
      }
    }
    return false;
  }

  dealTo(target, flipIt = false) { this.snapTopCardToPile(target, flipIt); }

  _tokenIsPlaceHolder(nth) { return this.getCardAt(nth).token === nullToken; }

  onCardFlipped(n) { }

  _discardPlaceHolder() {
    const placeholderIdx = this._findPlaceHolder();
    if (placeholderIdx <= this.count) {
      const extent = this.computeExtent();
      this.children.splice(placeholderIdx - 1, 1);
      this.refreshInPlace(extent);
    }
  }

  render(ctx, dx, dy) {
    if (this.isEmpty && this.showFootprint) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#777777';
      ctx.lineWidth = 3;
      var x = dx + this.computeCardAnchorX(this.count + 1);
      var y = dy + this.computeCardAnchorY(this.count + 1);
      CardImageFactory.setImageMask(ctx, x, y, CICM.width, CICM.height);
      ctx.fill();
      if (this.emptyHintText != null) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `bold ${this.markerRadius * 2}px sans-serif`;
        ctx.fillStyle = this.markerColor;
        ctx.fillText(
          this.emptyHintText, x + Math.trunc(CICM.width / 2), y + Math.trunc(CICM.height / 2));
      }
      this.onDrawMarker(ctx, x, y);
      ctx.restore();
    }
  }

  onDoubleTapped() {
    if (!this.isEmpty && this.topCard.isFaceup) this.tryTopCardToDoubleClickTargets();
  }

  cardIsCovered(nth) {
    const anyCardsAboveIt = () => {
      for (let n = nth + 1; n <= this.count; n++) {
        if (!this._tokenIsPlaceHolder(n) &&
          (this.computeCardAnchorX(nth) === this.computeCardAnchorX(n)) &&
          (this.computeCardAnchorY(nth) === this.computeCardAnchorY(n))) {
          return true;
        }
      }
      return false;
    };
    return (nth < this.count) && anyCardsAboveIt();
  }

  canDragUnitAt(nth) { return false; }
  canDragCardAt(nth) { return (nth === this.count) && !!this.getCardAt(nth).isFaceup; }

  /** @override */
  canSelectCardAt(nth) {
    return (this.count > 0) && ((nth === this.count) || this.canDragCardAt(nth) || this.canDragUnitAt(nth));
  }

  _isCardExposed(nth) {
    return !(this._tokenIsPlaceHolder(nth) || this.cardIsCovered(nth));
  }

  onPressed(dx, dy) {
    const pointHitsCard = (i, pixel) => {
      const left = this.computeCardAnchorX(i);
      const top = this.computeCardAnchorY(i);
      return new MutablePixelRectangle(left, top, CICM.width, CICM.height).containsPixel(pixel);
    };

    const leftMousePressCard = (dx, dy, nth) => {
      DragState.sourceOffset = new Pixel(dx, dy);
      if (this.canDragUnitAt(nth)) {
        this.tabletop.startDragging(this._grabCardsAt(nth));
      } else if (this.canDragCardAt(nth)) {
        this.tabletop.startDragging(this._grabCardAt(nth));
      }
    };

    let n;
    const clickPixel = new Pixel(dx, dy);
    for (n = this.count; n >= 1; --n) {
      if (pointHitsCard(n, clickPixel)) break;
    }

    if (n > 0 && n <= this.count) {
      leftMousePressCard(dx - this.computeCardAnchorX(n), dy - this.computeCardAnchorY(n), n);
    }
    return true;
  }

  _grabCardAt(nth) {
    this.onDragging();
    const token = this.getCardAt(nth).token;
    const drag = new CardProp(this.tabletop, token, { faceup: true });
    _dragToken = token;
    DragState.source = this;

    if (nth === this.count) {
      this.children.pop();
    } else {
      this.children[nth - 1].setVoid();
    }

    if (this.isEmpty) this.onEmptied();

    this.tabletop.addPropAtXY(
      drag,
      this.left + this.computeCardAnchorX(nth),
      this.top + this.computeCardAnchorY(nth),
      { layer: this.tabletop.topLayer }
    );
    return drag;
  }

  // NOTE: only used in bridge! should not be necessary
  _fan(dx, dy) {
    this.spacingX = dx;
    this.spacingY = dy;
    this.refresh();
  }
  fanRight() { this._fan(CICM.revealFanned, 0); }

  collapse() {
    this.hide();
    this.spacingX = 0;
    this.spacingY = 0;
    this.show();
  }

  onDrawMarker(ctx, dx, dy) { }

  toString() { return `CardPile:{}>${super.toString()}`; }
}

// NOTE: this should be included as part of the CardPile class!
export class FannedPile extends CardPile {
  constructor(tabletop, {
    capacity = 52,
    placement = Placement.calculated, row = 1, col = 1,
    fan = fanned.down,
    rankBuildOrder = RankBuildOrder.none,
    suitBuildRule = SuitBuildRule.any,
  } = {}) {
    super(tabletop, { 
      capacity, placement, row, col,
      fan, rankBuildOrder, suitBuildRule
    });
    this.enable();
  }

  /**
   * @param {*} nth The nth card in the pile.
   * @returns The x offset from the piles anchor point.
   */
  computeCardAnchorX(nth) {
    const getOffset = (n) => {
      let x = 0;
      for (let i = 2; i <= n; ++i) {
        x += (this.cards[i - 2].isFacedown
        ? CICM.revealFacedown 
        : CICM.revealFanned) * this.fan.x;
      }
      return x;
    };
    // Account for N/S seat view direction.
    return (this.facing === Seat.north) ? getOffset(this.count - nth + 1) : getOffset(nth);
  }

  computeCardAnchorY(nth) {
    let y = 0;
    for (let i = 2; i <= nth; ++i) {
      y += (this.cards[i - 2].isFacedown 
        ? CICM.revealFacedown 
        : CICM.revealStacked) * this.fan.y;
    }
    return y;
  }

  getWidth(tableWidth) {
    let l = this.anchor.x;
    let r = l + CICM.width;
    const loops = this.count + (this.showFootprint ? 1 : 0);
    for (let i = 1; i <= loops; i++) {
      l = Math.min(this.left, this.anchor.x + this.computeCardAnchorX(i));
      r = Math.max(this.right, this.anchor.x + this.computeCardAnchorX(i) + CICM.width);
    }
    return r - l;
  }

  getHeight(tableHeight) {
    let t = this.anchor.y;
    let b = t + CICM.height;
    const loops = this.count + (this.showFootprint ? 1 : 0);
    for (let i = 1; i <= loops; i++) {
      t = Math.min(t, this.anchor.y + this.computeCardAnchorY(i));
      b = Math.max(b, this.anchor.y + this.computeCardAnchorY(i) + CICM.height);
    }
    return b - t;
  }

  isSelectableAt(point) {
    return !this.isCovered && this.canSelectCardAt(this._getCardAtXY(point.x, point.y));
  }

  async onTapped(dx, dy) {
    if (this.isEmpty) {
      return super.onTapped(dx, dy);
    } else {
      const hit = this._getCardAtXY(dx, dy);
      if (hit > 0 && this.canSelectCardAt(hit)) {
        if (hit === this.count) await this.onTopCardTapped();
      }
      return true;
    }
  }

  _getCardAtXY(dx, dy) {
    if (this.count > 0) {
      const clickPixel = new Pixel(dx, dy);
      for (let n = this.count; n >= 1; n--) {
        if (this._getCardAtRect(n).containsPixel(clickPixel)) return n;
      }
    }
    return 0;
  }

  _getCardAtRect(n) {
    const left = this.computeCardAnchorX(n);
    const top = this.computeCardAnchorY(n);
    return new PixelRectangle(left, top, CICM.width, CICM.height);
  }

  onPressed(dx, dy) {
    if (!this.isCovered) return super.onPressed(dx, dy);
    return false;
  }

  onDropped(prop) {
    super.onDropped(prop);
    this.dragSource._topRemoved();
  }

  render(ctx, dx, dy) {
    for (let n = 1; n <= this.count; ++n) {
      if (this._isCardExposed(n)) {
        const card = this.getCardAt(n);
        if (card.token !== nullToken) {
          _paintCardProp(
            card, this.tabletop.game._cache,
            ctx,
            dx + this.computeCardAnchorX(n),
            dy + this.computeCardAnchorY(n)
          );
        }
      }
    }
    super.render(ctx, dx, dy);
  }
}

export class SquaredPile extends CardPile {
  constructor(tabletop, {
    capacity = 52,
    placement = Placement.calculated, row = 1, col = 1,
    rankBuildOrder = RankBuildOrder.none,
    suitBuildRule = SuitBuildRule.any,
    showCount = false
  } = {}) {
    super(tabletop, {
      capacity, placement, row, col,
      rankBuildOrder, suitBuildRule
    });
    this._counter = null;
    if (showCount) {
      this._counter = this.addBadge(new CardCountBadge(tabletop, this));
    }
  }

  get counter() { return this._counter; }

  render(ctx, dx, dy) {
    if (this.isEmpty) {
      super.render(ctx, dx, dy);
    } else if (this.topCard.token !== nullToken) {
      _paintCardProp(this.topCard, this.tabletop.game._cache, ctx, dx, dy);
    }
  }
}

/**
 * A prop that encapsulates a single playing card.
 */
export class CardSpot extends SquaredPile {
  constructor(tabletop) {
    super(tabletop, { capacity: 1 });
  }
}

/**
 * A "deck" of playing cards.
 */
export class CardDeck extends SquaredPile {
  constructor(tabletop, { packCount = 1 } = {}) {
    super(tabletop, { capacity: packCount * 52, showCount: true });
    if (packCount <= 0) throw new Error("packCount must be > 0");
    this.packCount = packCount;
    this.placement = Placement.bottomCenter;
    this.reset();
    this.shuffle();
  }

  /**
   * Loads the deck with a standard 52-card pack repeated `packCount` times.
   */
  reset() {
    this.snapDiscard();
    for (let n = 1; n <= this.packCount; n++) {
      TOKEN_PACK.forEach((token) => {
        this.addCard(token, { faceup: false });
      });
    }
  }

  accepts(token) { return false; }
}

export class HandProp extends CardCollection {
  constructor(tabletop, seat, { isUser = false } = {}) {
    super(tabletop);
    this.seat = seat;
    this.facing = seat;
    this._isUser = isUser;
    this.isEnabled = false;
  }

  get isUser() { return this._isUser; }
  set isUser(val) { this._isUser = val; }

  get hiddenSpacing() { return Math.trunc(CICM.width / 10); }
  get exposedSpacingX() { return Math.max(27, Math.trunc(CICM.revealFanned * 1.7)); }
  get exposedSpacingY() { return CICM.revealStacked; }

  get overlap() {
    return this.isUser
      ? (this._isNorthSouth ? this.exposedSpacingX : this.exposedSpacingY)
      : this.hiddenSpacing;
  }

  getAnchor(metrics) {
    return new Pixel(this._anchorX(this.seat), this._anchorY(this.seat));
  }

  computeExtent() {
    return new PixelRectangle(
      this._anchorX(this.seat),
      this._anchorY(this.seat),
      this._handWidth(this.seat),
      this._handHeight(this.seat)
    );
  }

  computeCardAnchorX(nth) {
    return this._anchorX(this.seat) + this.getSlotDX(nth - 1);
  }

  _anchorX(who) {
    switch (this.seat) {
      case Seat.west: return this.tabletop.left;
      case Seat.east: return this.tabletop.right - CICM.width;
      default: return centerInPixelRange(this._handWidth(this.seat), 0, this.tabletop.width);
    }
  }

  _handWidth(seat) {
    switch (seat) {
      case Seat.north:
      case Seat.south:
        return Linear.spanOfItems(this.cards.length, CICM.width, this.spacingX);
      default:
        return CICM.width;
    }
  }

  computeCardAnchorY(nth) {
    return this._anchorY(this.seat) + (this._isNorthSouth ? 0 : this.spacingY * (nth - 1));
  }

  _anchorY(seat) {
    const edgeMargin = this.tabletop.edgeMargin;
    const game = this.tabletop.game;
    switch (seat) {
      case Seat.north:
        return centerInPixelRange(this._handHeight(seat), edgeMargin, this.tabletop.top + game.cellHeight);
      case Seat.south:
        const rowOffset = game.getRowOffset(game.rowsRequired);
        return centerInPixelRange(this._handHeight(seat), this.tabletop.topMargin + rowOffset, this.tabletop.height - edgeMargin);
      default:
        return centerInPixelRange(this._handHeight(seat), this.tabletop.top, this.tabletop.bottom);
    }
  }

  _handHeight(seat) {
    switch (seat) {
      case Seat.north:
      case Seat.south:
        return CICM.height;
      default:
        return Linear.spanOfItems(this.cards.length, CICM.height, this.spacingY);
    }
  }

  get _isNorthSouth() { return (this.seat === Seat.north || this.seat === Seat.south); }

  addChild(prop) {
    prop.faceup = this.isUser; // NOTE:
    prop.isEnabled = !!this.isUser;
    prop.isDraggable = !!this.isUser;
    super.addChild(prop);
    this.onTabletopResized(this.tabletop.width, this.tabletop.height);
    return prop;
  }

  onDropped(prop) {
    this._adjustLayout();
  }

  onLosingCustody(prop) {
    super.onLosingCustody(prop);
    this._adjustLayout();
  }

  onTabletopResized(w, h) {
    this.spacingX = this._isNorthSouth ? this.overlap : 0;
    this.spacingY = !this._isNorthSouth ? this.overlap : 0;
    super.onTabletopResized(w, h);
    this._adjustLayout();
  }

  _adjustLayout() {
    this.spacingX = this._isNorthSouth ? this.overlap : 0;
    this.spacingY = !this._isNorthSouth ? this.overlap : 0;
    this.children.forEach((child, index) => {
      child.snapToPoint(this.computeCardAnchor(index + 1));
    });
  }

  toString() { return `HandProp:{SEAT:${this.seat}|USER:${this.isUser}}>${super.toString()}`; }
}

const _supportedSizeCount = () => _maxCardWidth - CardImageFactory.minImageWidth;
const _supportedHeightAt = (n) => CardImageFactory.getMetrics(_supportedWidthAt(n)).height;
const _supportedWidthAt = (n) => CardImageFactory.minImageWidth + (n - 1);

const _largestThatFits = (n, spacing, span, margin, checkForWidth) => {
  const whichSize = (nth) => checkForWidth ? _supportedWidthAt(nth) : _supportedHeightAt(nth);
  let i = _supportedSizeCount();
  while (i > 1 && ((whichSize(i) * n + (n * spacing - spacing)) > (span - margin * 2))) {
    --i;
  }
  return _supportedWidthAt(i);
};

const _bestColFit = (n, spacing, span, margin) => _largestThatFits(n, spacing, span, margin, true);

const _bestRowFit = (n, spacing, span, margin) => _largestThatFits(n, spacing, span, margin, false);

/**
 * Calculates a card width that best fits the given layout constraints.
 */
function _getBestFitCardWidth(nColumns, nRows, gutter, tabletopWidth, tabletopHeight, edgeMargin) {
  return Math.min(
    _bestColFit(nColumns, gutter, tabletopWidth, edgeMargin),
    _bestRowFit(nRows, gutter, tabletopHeight, edgeMargin)
  );
}

export class TabletopCardGame extends TabletopGame {
  #packs;

  constructor(storage, tabletop, factory, { packs = 1 } = {}) {
    super(tabletop);
    this._storage = storage;
    this.#packs = packs;

    const bestWidth = _getBestFitCardWidth(
      this.columnsRequired,
      this.rowsRequired,
      this.gutter,
      tabletop.width,
      tabletop.height,
      tabletop.edgeMargin
    );

    this._cache = new CardImageCache(factory, bestWidth);
  }

  get storage() { return this._storage; }
  get packs() { return this.#packs; }
  get cellWidth() { return this._cache.currentWidth; }
  get cellHeight() { return this._cache.currentHeight; }

  setup() {
    super.setup();
    this.deck = new CardDeck(this.tabletop, { packCount: this.#packs });
    this.tabletop.addProp(this.deck, { show: false });
  }  

  /** @override */
  async start() {
    await this.deal();
    await sleep(Delay.play);
    await this.postDeal();
  }

  /** @override */
  onResized(tabletop) {
    const bestWidth = _getBestFitCardWidth(
      this.columnsRequired,
      this.rowsRequired,
      this.gutter,
      tabletop.width,
      tabletop.height,
      tabletop.edgeMargin
    );
    this._cache.resetImageWidth(bestWidth);
  }
}
