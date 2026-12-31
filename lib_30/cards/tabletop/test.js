import {
  Badge, ButtonBase,
  DragState,
  GameGrid,
  HtmlProp, HtmlLabel,
  Linear,
  MutablePixelRectangle,
  Pixel, PixelRectangle, Placement, Point, Prop,
  Seat,
  Tabletop, TabletopGame, TappableButton,
  VoiceRecorder,
  centerInRange
} from "./tabletop.js";

const mockTabletop = {
  width: () => 1000,
  height: () => 800,
  refreshRectangle: () => { }
}

describe("Pixel Geometry", () => {
  it("Convert to Rectangle", () => {
    const rectangle = new MutablePixelRectangle(10, 20, 15, 30).toRectangle();
    expect(rectangle.left).toBe(10);
    expect(rectangle.top).toBe(20);
    expect(rectangle.width).toBe(15);
    expect(rectangle.height).toBe(30);
  });

  describe("Pixel rectangle", () => {
    // Declared in the describe block to share across sibling tests
    const pixelRectangle = new PixelRectangle(10, 20, 15, 30);

    it("contains pixel inside", () => {
      const pixel = new Pixel(15, 25);
      expect(pixelRectangle.containsPixel(pixel)).toBe(true);
    });

    it("does not contain pixel outside", () => {
      const pixel = new Pixel(5, 25);
      expect(pixelRectangle.containsPixel(pixel)).toBe(false);
    });

    it("contains pixel on edge", () => {
      const pixel = new Pixel(10, 20);
      expect(pixelRectangle.containsPixel(pixel)).toBe(true);
    });

    it("does not contain pixel just outside right edge", () => {
      const pixel = new Pixel(25, 25);
      expect(pixelRectangle.containsPixel(pixel)).toBe(false);
    });

    it("does not contain pixel just outside bottom edge", () => {
      const pixel = new Pixel(15, 50);
      expect(pixelRectangle.containsPixel(pixel)).toBe(false);
    });
  });
});

describe("Length", () => {
  it("centered within a range.", () => {
    expect(centerInRange(10, 20, 50)).toBe(30);
    expect(centerInRange(0, 20, 50)).toBe(35);
    expect(centerInRange(10, -20, 20)).toBe(-5);
    expect(centerInRange(0.5, 1.1, 1.9)).toBe(1.25);
  });
});

describe("Linear", () => {
  describe("Span of", () => {
    it("n things of fixed length spaced by a fixed amount.", () => {
      expect(Linear.spanOfItems(0, 10, 0)).toBe(0);
      expect(Linear.spanOfItems(1, 20, 0)).toBe(20);
      expect(Linear.spanOfItems(2, 30, 5)).toBe(35);
      expect(Linear.spanOfItems(3, 40, 10)).toBe(60);
    });
  });
});

describe("Game metrics", () => {
  it("defaults to a 6 x 4 grid of cards.", () => {
    expect(new GameGrid().columnsRequired).toBe(6);
    expect(new GameGrid().rowsRequired).toBe(4);
  });
});

describe("Prop Class", () => {
  let mockTabletop;
  let uut;

  beforeEach(() => {
    mockTabletop = {
      width: 800,
      height: 600,
      edgeMargin: 0,
      bottomMargin: 0,
      handLayer: [],
      refreshRectangle: jasmine.createSpy('refreshRectangle')
    };

    uut = new Prop(mockTabletop);
    spyOn(uut, 'refresh').and.callThrough();
    spyOn(uut, 'onEnabled').and.callThrough();
    spyOn(uut, 'onDisabled').and.callThrough();
    spyOn(uut, 'onHiding').and.callThrough();
    spyOn(uut, 'onHidden').and.callThrough();
    spyOn(uut, 'onShowing').and.callThrough();
    spyOn(uut, 'onShown').and.callThrough();
  });

  describe("constructor", () => {
    it("default state", () => {
      uut = new Prop(mockTabletop);
      expect(uut.anchor.x).toBe(0);
      expect(uut.anchor.y).toBe(0);  
      expect(uut.brightness).toBe(1.0);
      expect(uut.children.length).toBe(0);
      expect(uut.facing).toBe(Seat.south);
      expect(uut.gridCol).toBe(1);
      expect(uut.gridRow).toBe(1);
      expect(uut.height).toBe(0);
      expect(uut.placement).toBe(Placement.calculated);
      expect(uut.ordinal).toBe(1);
      expect(uut.index).withContext("one less than ordinal").toBe(0);
      expect(uut.isDimmed).toBe(false);
      expect(uut.isDraggable).toBe(false);
      expect(uut.isEnabled).toBe(false);
      expect(uut.isVisible).toBe(true);
      expect(uut.owner).toBeNull();
      expect(uut.updating).toBe(false);
      expect(uut.width).toBe(0);
    });

    it("with optional size arguments", () => {
      uut = new Prop(mockTabletop, { width: 123, height: 345 });
      expect(uut.width).toBe(123);
      expect(uut.height).toBe(345);
      expect(uut.getWidth(999)).toBe(123);
      expect(uut.getHeight(999)).toBe(345);
    });
  });

  describe("Hiding", () => {
    it("sets visibility to false.", () => {
      uut.hide();
      expect(uut.isVisible).toBe(false);
    });

    describe("invokes", () => {
      it("onHiding.", () => {
        uut.show();
        uut.hide();
        expect(uut.onHiding).toHaveBeenCalled();
      });

      it("refresh.", () => {
        uut.show();
        uut.hide();
        expect(uut.refresh).toHaveBeenCalled();
      });

      it("onHidden.", () => {
        uut.show();
        uut.hide();
        expect(uut.onHidden).toHaveBeenCalled();
      });
    });

    describe("is", () => {
      it("executed if prop is already visible.", () => {
        uut.visible = true;
        uut.hide();
        expect(uut.onHidden).toHaveBeenCalled();
      });
    });
  });

  describe("Showing", () => {
    it("sets visibility to true.", () => {
      uut.visible = false;
      uut.show();
      expect(uut.isVisible).toBe(true);
    });

    describe("invokes", () => {
      it("onShowing.", () => {
        uut.visible = false;
        uut.show();
        expect(uut.onShowing).toHaveBeenCalled();
      });

      it("refresh.", () => {
        uut.visible = false;
        uut.show();
        expect(uut.refresh).toHaveBeenCalled();
      });

      it("onShown.", () => {
        uut.visible = false;
        uut.show();
        expect(uut.onShown).toHaveBeenCalled();
      });
    });

    describe("is", () => {
      it("executed if prop is hidden.", () => {
        uut.visible = false;
        uut.show();
        expect(uut.onShown).toHaveBeenCalled();
      });
    });
  });

  it("on losing ownership removes it from the list of props.", () => {
    const child1 = jasmine.createSpyObj('Prop', ['acceptsDrop']);
    const child2 = jasmine.createSpyObj('Prop', ['acceptsDrop']);
    const child3 = jasmine.createSpyObj('Prop', ['acceptsDrop']);
    
    uut.children.push(child1, child2, child3);
    uut.onLosingCustody(child2);
    expect(uut.children[1]).toBe(child3);
  });

  describe("Placement:", () => {
    it("bottom.", () => {
      mockTabletop.edgeMargin = 20;
      mockTabletop.bottomMargin = 10; 
      uut = new Prop(mockTabletop, { width: 10, height: 15 });
      expect(uut.getAnchorY(Placement.bottomCenter))
        .withContext('table height - edge - prop height')
        .toBe(565);
    });
  });

  describe("state", () => {
    it("extent", () => {
      const prop = new Prop(mockTabletop, { width: 50, height: 60 });
      expect(prop.top).toBe(0);
      expect(prop.bottom).toBe(60);
      expect(prop.left).toBe(0);
      expect(prop.right).toBe(50);
      prop.anchor = new Pixel(11, 22);
      expect(prop.anchor.x).toBe(11);
      expect(prop.anchor.y).toBe(22);
    });

    it("dragging state", () => {
      expect(uut.isDragging).toBe(false);
      DragState.prop = uut;
      expect(uut.isDragging).toBe(true);
      DragState.prop = null;
      expect(uut.isDragging).toBe(false);
    });
  });

  describe("Extent of a prop", () => {
    beforeEach(() => {
      uut = new Prop(mockTabletop, { width: 100, height: 50 });
      uut.anchor = new Pixel(60, 30);
    });

    it("is based on it's anchor and size.", () => {
      expect(uut.computeExtent()).toEqual(new PixelRectangle(60, 30, 100, 50));
    });

    describe("includes contributions from", () => {
      it("all *visible* badges surrounding the prop", () => {
        const topLeftBadge = jasmine.createSpyObj('Badge', ['computeExtent']);
        topLeftBadge.width = 10;
        topLeftBadge.height = 5;
        topLeftBadge.anchor = new Pixel(50, 25);
        topLeftBadge.isOn = true;
        topLeftBadge.computeExtent.and.returnValue(new PixelRectangle(50, 25, 10, 5));
        
        uut.badges.push(topLeftBadge);
        expect(uut.computeExtent()).toEqual(new PixelRectangle(50, 25, 110, 55));
        
        const bottomRightBadge = jasmine.createSpyObj('Badge', ['computeExtent']);
        bottomRightBadge.width = 8;
        bottomRightBadge.height = 12;
        bottomRightBadge.anchor = new Pixel(160, 130);
        bottomRightBadge.computeExtent.and.returnValue(new PixelRectangle(160, 130, 8, 12));
        uut.badges.push(bottomRightBadge);
        
        bottomRightBadge.isOn = false;    
        expect(uut.computeExtent())
          .withContext("badge is *not* ON")
          .toEqual(new PixelRectangle(50, 25, 110, 55));
          
        bottomRightBadge.isOn = true;    
        expect(uut.computeExtent())
          .withContext("badge is ON")
          .toEqual(new PixelRectangle(50, 25, 110 + 8, 105 + 12));
      });

      xit("all *visible* children", () => {
        const child = jasmine.createSpyObj('Prop', ['computeExtent']);
        child.width = 102;
        child.height = 52;
        child.anchor = new Pixel(59, 29);
        child.computeExtent.and.returnValue(new PixelRectangle(59, 29, 102, 52));
        uut.children.push(child);
        
        child.isVisible = false;    
        expect(uut.computeExtent()).withContext("child is *not* VISIBLE").toEqual(new PixelRectangle(60, 30, 100, 50));
        
        child.isVisible = true;    
        expect(uut.computeExtent()).withContext("child is VISIBLE").toEqual(new PixelRectangle(59, 29, 102, 52));
      });
    });
  });

  describe("invokes", () => {
    it("onEnabled only after transitioning from disabled.", () => {
      uut.isEnabled = false;
      uut.enable();
      expect(uut.isEnabled).toBe(true);
      expect(uut.onEnabled).toHaveBeenCalledTimes(1);
      
      uut.enable();
      expect(uut.onEnabled).toHaveBeenCalledTimes(1);
    });

    it("onDisabled only after transitioning from enabled.", () => {
      uut.isEnabled = true;
      uut.disable();
      expect(uut.isEnabled).toBe(false);
      expect(uut.onDisabled).toHaveBeenCalledTimes(1);
      
      uut.disable();
      expect(uut.onDisabled).toHaveBeenCalledTimes(1);
    });

    it("losing custody on the prop owner, if any, after accepting the drop.", () => {
      const owner = jasmine.createSpyObj('Prop', ['onLosingCustody']);
      const dropped = jasmine.createSpyObj('Prop', ['acceptsDrop']);
      dropped.owner = null;
      
      uut.onDropped(dropped);
      expect(owner.onLosingCustody).not.toHaveBeenCalled();
      
      dropped.owner = owner;
      dropped.acceptsDrop.and.returnValue(true);
      uut.onDropped(dropped);
      expect(owner.onLosingCustody).toHaveBeenCalledWith(dropped);
      expect(owner.onLosingCustody).toHaveBeenCalledTimes(1);
    });
  });

  it("contains a point (relative to tabletop)", () => {
    const prop = new Prop(mockTabletop, { width: 10, height: 20 });
    expect(prop.containsPixel(new Pixel(0, 0))).toBe(true);
    expect(prop.containsPixel(new Pixel(10, 20))).toBe(false);
    expect(prop.containsPixel(new Pixel(-1, -1))).toBe(false);
  });

  it("is selectable at any offset within its containing rectangle.", () => {
    const prop = new Prop(mockTabletop, { width: 10, height: 20 });
    expect(prop.isSelectableAt(new Point(5, 10))).toBe(true);
  });

  it("bulk badge removal.", () => {
    mockTabletop.handLayer = [];
    uut.badges.push(jasmine.createSpyObj('Badge', ['hide']));
    uut.removeBadges();
    expect(uut.badges.length).toBe(0);
  });

  it("completes onTapped", async () => {
    const prop = new Prop(mockTabletop);
    await expectAsync(prop.onTapped(0, 0)).toBeResolved();
  });

  it("hits a target when at least 25% (default) of it's area intersects the target area.", () => {
    const prop = new Prop(mockTabletop, { width: 100, height: 100 });
    expect(prop.hitsRectangle(new PixelRectangle(0, 0, 100, 25))).toBe(true);
    expect(prop.hitsRectangle(new PixelRectangle(0, 1, 100, 24))).toBe(false);
  });

  it("misses a target when it does NOT intersect the area.", () => {
    const prop = new Prop(mockTabletop, { width: 10, height: 20 });
    expect(prop.hitsRectangle(new PixelRectangle(1000, 2000, 10, 20))).toBe(false);
  });
});

describe("Prop State Persistence", () => {
  let mockTabletop;
  let uut;

  beforeEach(() => {
    mockTabletop = {
      width: 800,
      height: 600,
      edgeMargin: 0,
      bottomMargin: 0,
      handLayer: [],
      refreshRectangle: jasmine.createSpy('refreshRectangle')
    };

    // uut = new Prop(mockTabletop);
    // spyOn(uut, 'refresh').and.callThrough();
    // spyOn(uut, 'onEnabled').and.callThrough();
    // spyOn(uut, 'onDisabled').and.callThrough();
    // spyOn(uut, 'onHiding').and.callThrough();
    // spyOn(uut, 'onHidden').and.callThrough();
    // spyOn(uut, 'onShowing').and.callThrough();
    // spyOn(uut, 'onShown').and.callThrough();
  });

  describe("Prop state persistence:", () => {
    it("captures current state in a generic object.", () => {
      const uut = new Prop(mockTabletop, { width: 50, height: 60 });
      uut.placement = Placement.gameGrid;
      const state = uut.toState();
      expect(state.wdth).toBe(50);
      expect(state.hIt).toBe(60);
      expect(state.plAsmnt).toBe(Placement.gameGrid);
      expect(state.chldrn).toEqual([]);
    });
  });
});

describe("Voice recorder", () => {
  beforeEach(() => {
    // Empty setup block matching original source
  });

  afterEach(() => {
    VoiceRecorder.stop();
    VoiceRecorder.erase();
  });      

  describe("recording property", () => {
    it("returns false when not recording.", () => {
      expect(VoiceRecorder.recording).toBe(false);
    });

    it("returns true when recording.", () => {
      VoiceRecorder.start();
      expect(VoiceRecorder.recording).toBe(true);
    });
  });

  it("does not record when switched off.", () => {
    VoiceRecorder.start();
    VoiceRecorder.record(1, "recording");
    VoiceRecorder.stop();
    VoiceRecorder.record(1, "don't record this message");
    expect(VoiceRecorder.last.text).toBe('recording');
    VoiceRecorder.start();
    VoiceRecorder.record(1, "record this message");
    expect(VoiceRecorder.last.text).toBe('record this message');
  });

  it("allows read access to any message.", () => {
    VoiceRecorder.start();
    VoiceRecorder.erase();
    VoiceRecorder.record(1, 'message 1');
    VoiceRecorder.record(1, 'message 2');
    VoiceRecorder.record(1, 'message 3');
    expect(VoiceRecorder.peek(1).text).toBe('message 2');
  });

  describe("erase method", () => {
    beforeEach(() => {
      VoiceRecorder.start();
    });

    afterEach(() => {
      VoiceRecorder.stop();
    });   

    it("allows you to erase all recorded messages on demand.", () => {
      VoiceRecorder.start();
      VoiceRecorder.record(1, 'blah blah');
      VoiceRecorder.erase();
      expect(VoiceRecorder.count).toBe(0);
    });

    // Skipped test due to migration breaks translated to 'xit'
    xit("invokes listener when messages are erased.", async () => {
      VoiceRecorder.record(1, 'message 1');
      let invoked = false;
      let listen = VoiceRecorder.erased.listen((event) => {
        invoked = true;
      });
      VoiceRecorder.erase();
      expect(invoked).toBe(true);
      listen.cancel();
    });

    xit("does not invoke listener when there are no messages.", (done) => {
      let invoked = false;
      let listen = VoiceRecorder.erased.listen((event) => {
        invoked = true;
      });
      VoiceRecorder.erase();
      
      // Allow event loop cycle to check for asynchronous callbacks
      setTimeout(() => {
        expect(invoked).toBe(false);
        listen.cancel();
        done();
      }, 50);
    });
  });

  describe("broadcasts an event", () => {
    beforeEach(() => {
      VoiceRecorder.start();
    });

    afterEach(() => {
      VoiceRecorder.stop();
    });   

    // Skipped test due to migration breaks translated to 'xit'
    xit("after a message is recorded.", async () => {
      let count = 0;
      let listen = VoiceRecorder.recorded.listen((event) => {
        count++;
      });
      VoiceRecorder.record(1, 'message 1');
      VoiceRecorder.record(1, 'message 2');
      VoiceRecorder.record(1, 'message 3');
      expect(count).toBe(3);
      listen.cancel();
    });
  });
});

class MockProp {}

class MockTabletop {}

class TestableBadge extends Badge {
  constructor(parent, { initiallyOn = false, color = 'red', content = '' } = {}) {
    super(new MockTabletop(), parent, {
      initiallyOn: initiallyOn,
      color: color,
      content: content
    });
  }

  show() {
    // Override to prevent actual rendering in tests
  }

  hide() {
    // Override to prevent actual rendering in tests
  }
}

describe("Badge", () => {
  it("defaults.", () => {
    var badge = new TestableBadge(new MockProp());
    expect(badge.color).toBe('red');
    expect(badge.content).toBe('');
    expect(badge.isOn).toBe(false);
  });

  it("color and content", () => {
    var badge = new TestableBadge(new MockProp(), { color: 'blue', content: 'Test' });
    expect(badge.color).toBe('blue');
    expect(badge.content).toBe('Test');
  });

  it("parent prop", () => {
    var parent = new MockProp();
    var badge = new TestableBadge(parent);
    expect(badge.parent).toBe(parent);
  });

  it("switch On/Off", () => {
    var badge = new TestableBadge(new MockProp());
    expect(badge.isOn).toBe(false);
    badge.onOffSwitch = true;
    expect(badge.isOn).toBe(true);
    badge.onOffSwitch = false;
    expect(badge.isOn).toBe(false);
  });
});

class _TestableButtonBase extends ButtonBase {
  constructor() {
    super(new MockTabletop());
    this.wasRefreshed = false;
  }

  refresh() {
    this.wasRefreshed = true;
  }
}

describe("ButtonBase", () => {
  it("named arguments in the constructor are reflected in the properties.", () => {
    expect(new TappableButton(mockTabletop, () => {}, { text: 'foo' }).text).toBe('foo');
    expect(new TappableButton(mockTabletop, () => {}, { placement: Placement.bottomLeft }).placement).toBe(Placement.bottomLeft);
  });

  describe("invokes", () => {
    let uut;

    beforeEach(() => {
      uut = new _TestableButtonBase();
    });

    describe("refresh when", () => {
      it("enabled.", () => {
        uut.wasRefreshed = false;
        uut.isEnabled = false;
        uut.enable();
        expect(uut.wasRefreshed).toBe(true);
      });

      it("disabled.", () => {
        uut.wasRefreshed = false;
        uut.isEnabled = true;
        uut.disable();
        expect(uut.wasRefreshed).toBe(true);
      });
    });
  });
});

describe("Native", () => {
  describe("element", () => {
    it("visibility.", () => {
      var element = document.createElement('p');
      var uut = new HtmlProp(mockTabletop, element);
      uut.show();
      expect(element.style.display).toBe('block');
      uut.hide();
      expect(element.style.display).toBe('none');
    });
  });

  describe("label", () => {
    let element;

    beforeEach(() => {
      element = document.createElement('p');
      element.textContent = 'Native Label Testing';
    });

    it("constructor should hook-up to HTML element.", () => {
      var uut = new HtmlLabel(mockTabletop, element);
      expect(uut.text).toBe('Native Label Testing');
    });

    it("text property setter.", () => {
      var uut = new HtmlLabel(mockTabletop, element);
      uut.text = 'Hello World!';
      expect(uut.text).toBe('Hello World!');
    });
  });
});

class FakeTabletop {
  constructor(widthValue = 640, heightValue = 480) {
    this.widthValue = widthValue;
    this.heightValue = heightValue;
    this.surfaceLayerValue = [];
    this.handLayer = [];
    this.pointerReleaseTarget = null;
    this.enabled = true;
  }

  get bottom() {
    return this.height;
  }

  get height() {
    return this.heightValue;
  }

  get left() {
    return 0;
  }

  get right() {
    return this.width;
  }

  get surfaceLayer() {
    return this.surfaceLayerValue;
  }

  get top() {
    return 0;
  }

  get width() {
    return this.widthValue;
  }

  addProp(prop, { after, layer, show = true } = {}) {
    this.surfaceLayer.add(prop);
    return prop;
  }

  refreshRectangle(rectangle) {}
}

class TestableTabletopGame extends TabletopGame {
  constructor(tabletop) {
    super(tabletop || new FakeTabletop());
    this.rowsRequiredOverride = null;
    this.columnsRequiredOverride = null;
    this.gutterOverride = null;
    this.cellWidthOverride = 25;
    this.cellHeightOverride = 45;
    this.widthOverride = null;
    this.heightOverride = null;
    this.onSetupInvoked = false;
  }

  static withTabletop(tabletop) {
    return new TestableTabletopGame(tabletop);
  }

  static withMockTabletop(tabletop) {
    return new TestableTabletopGame(tabletop);
  }

  get rowsRequired() {
    return this.rowsRequiredOverride !== null ? this.rowsRequiredOverride : super.rowsRequired;
  }

  get columnsRequired() {
    return this.columnsRequiredOverride !== null ? this.columnsRequiredOverride : super.columnsRequired;
  }

  get gutter() {
    return this.gutterOverride !== null ? this.gutterOverride : super.gutter;
  }

  /** @override */
  setup() {
    this.onSetupInvoked = true;
  }
  
  get width() {
    return this.widthOverride !== null ? this.widthOverride : super.width;
  }

  get height() {
    return this.heightOverride !== null ? this.heightOverride : super.height;
  }

  onResized(tabletop) {}
  
  get cellWidth() {
    return this.cellWidthOverride;
  }

  get cellHeight() {
    return this.cellHeightOverride;
  }
}

describe("Tabletop game", () => {
  beforeEach(() => {
    // spyOnProperty(mockTabletop, 'width', 'get').and.returnValue(1000);
    // spyOnProperty(mockTabletop, 'height', 'get').and.returnValue(800);
  });

  it("setup must invoke onSetup.", () => {
    let game = new TestableTabletopGame();
    game.setup();
    expect(game.onSetupInvoked).toBe(true);
  });

  it("grid gutter must be at least 3 pixels.", () => {
    let game = TestableTabletopGame.withTabletop(new FakeTabletop(10, 10));
    expect(game.gutter).toBe(3);
  });

  it("grid gutter size favors an odd number of pixels.", () => {
    let game = TestableTabletopGame.withTabletop(new FakeTabletop(150 * 4, 150 * 4));
    expect(game.gutter).toBe(5);
  });

  it("pile spacing should increase for wider tabletops.", () => {
    let game = TestableTabletopGame.withTabletop(new FakeTabletop(150 * 10, 150 * 10));
    expect(game.gutter > GameGrid.minGutter).toBe(true);
  });

  describe("bounds", () => {
    let uut;

    beforeEach(() => {
      uut = TestableTabletopGame.withMockTabletop(mockTabletop);
      uut.widthOverride = 500;
      uut.heightOverride = 600;
      uut.gutterOverride = 5;
      // spyOnProperty(mockTabletop, 'leftMargin', 'get').and.returnValue(50);
      // spyOnProperty(mockTabletop, 'topMargin', 'get').and.returnValue(100);
    });

    xit("returns the bounding rectangle of the game grid area..", () => {
      let bounds = uut.bounds;
      expect(bounds.left).toBe(50);
      expect(bounds.top).toBe(100);
      expect(bounds.width).toBe(500);
      expect(bounds.height).toBe(600);
    });

    xit("of a grid row returns the bounding rectangle for the entire row.", () => {
      uut.rowsRequiredOverride = 3;
      uut.columnsRequiredOverride = 4;
      let bounds = uut.getRowBounds(2);
      expect(bounds.left).withContext("left-margin").toBe(50);
      expect(bounds.top).withContext("top-margin + offset to the row").toBe(100 + 1 * (45 + 5));
      expect(bounds.width).toBe(500);
      expect(bounds.height).toBe(45);
    });

    xit("of a grid column returns the bounding rectangle for the entire column.", () => {
      uut.rowsRequiredOverride = 3;
      uut.columnsRequiredOverride = 4;
      let bounds = uut.getColumnBounds(4);
      expect(bounds.left).withContext("left-margin + offset to the column").toBe(140);
      expect(bounds.top).withContext("top-margin").toBe(100);
      expect(bounds.width).toBe(25);
      expect(bounds.height).toBe(600);
    });

    xit("of a grid cell returns the bounding rectangle of the cell.", () => {
      uut.rowsRequiredOverride = 3;
      uut.columnsRequiredOverride = 5;
      let bounds = uut.getCellBounds(2, 3);
      expect(bounds.left).withContext("left-margin + offset to the column").toBe(110);
      expect(bounds.top).withContext("topMargin + offset to the row").toBe(150);
      expect(bounds.width).toBe(uut.cellWidth);
      expect(bounds.height).toBe(uut.cellHeight);
    });
  });
});

class CanvasElementProxy {
  constructor({ width = 800, height = 600 } = {}) {
    this.width = width;
    this.height = height;
    this.draggable = false;
  }
}

class FakeProp extends Prop {
  constructor(anchorX = 0, anchorY = 0) {
    super({width: 10, height: 10});
    this.acceptsDropValue = false;
    this.hitsRectangleValue = true;
    this._anchorX = anchorX;
    this._anchorY = anchorY;

    // this.isDraggable = false;
    // this.owner = null;
    // this.layer = null;
    // this.onTappedInvoked = false;
    this.onDroppedInvoked = false;
    // this.isEnabled = true;
    this.isCoveredValue = false;
    // this.onLosingCustodyLastArgument = null;
    // this.isVisibleValue = true;
  }

  get anchor() {
    return new Pixel(this._anchorX, this._anchorY);
  }

  get left() {
    return this.anchor.x;
  }

  get top() {
    return this.anchor.y;
  }

  get isVisible() {
    return this.isVisibleValue;
  }

  get isCovered() {
    return this.isCoveredValue;
  }

  get extent() {
    return new PixelRectangle(this.left, this.top, this.width, this.height);
  }

  containsPixel(pixel) {
    return true;
  }

  /** @override */
  async onTapped(dx, dy) {
    this.onTappedInvoked = true;
    return Promise.resolve(true);
  }

  acceptsDrop(prop) {
    return this.acceptsDropValue;
  }

  onDropped(prop) {
    this.onDroppedInvoked = true;
  }

  hitsRectangle(target, overlap = 0.25) {
    return this.hitsRectangleValue;
  }

  isSelectableAt(offset) {
    return true;
  }

  onPressed(dx, dy) {
    return true;
  }

  hide() {}

  show() {}

  addChild(prop) {
    return prop;
  }

  onLosingCustody(prop) {
    this.onLosingCustodyLastArgument = prop;
  }
}

class TestableTabletop extends Tabletop {
  constructor(host, surface) {
    super(host, surface);
    this.surfaceLayerValue = [];
    this.cursorValue = 'default';
    // this.handLayer = [];
    // this.topLayer = [];
    // this.pointerReleaseTarget = null;
  }

  get cursor() {
    return this.cursorValue;
  }

  get surfaceLayer() {
    return this.surfaceLayerValue;
  }

  get edgeMargin() {
    return 1;
  }

  stopDragging() {
    // Implementation can be added if needed for specific tests
  }
}

const mockHost = {
  hostDocument: {getElementById: () => { return {}; }}
};

let tabletop;

describe("Tabletop", () => {
  const mockProp = {
    anchor: new Pixel(10, 20),
    width: 10,
    height: 20,
    badges: [],
    onPlaced: () => null,
    onTabletopResized: () => null
  }

  beforeEach(() => {
    tabletop = new TestableTabletop(mockHost, new CanvasElementProxy({ width: 600, height: 800 }));
    // tabletop.surfaceLayer = [];
    // tabletop.handLayer = [];
    // tabletop.topLayer = [];
    // tabletop.pointerReleaseTarget = null;
  });

  describe("dimensions", () => {    
    describe("CONSTRUCTOR:", () => {
      it("Is enabled by default.", () => {
        expect(tabletop.enabled).toBe(true);
      });
    });

    describe("PROPERTY:", () => {
      it("Default margins (no game yet).", () => {
        expect(tabletop.leftMargin).toBe(tabletop.edgeMargin);
        expect(tabletop.rightMargin).toBe(tabletop.edgeMargin);
        expect(tabletop.topMargin).toBe(tabletop.edgeMargin);
        expect(tabletop.bottomMargin).toBe(tabletop.edgeMargin);
      });
    });

    it("metrics", () => {
      expect(tabletop.width).toBe(600);
      expect(tabletop.height).toBe(800);
      expect(tabletop.wide).toBe(598);
      expect(tabletop.high).toBe(798);
    });
  });

  describe("When not dragging, the tabletop pointer-released handler should", () => {
    xit("invoke the target prop on-tapped handler when released within the prop bounds.", () => {
      let localTabletop = new TestableTabletop(mockHost, new CanvasElementProxy({ width: 600, height: 800 }));
      let targetProp = mockProp;
      localTabletop.surfaceLayer = [targetProp];
      localTabletop.onPointerReleased(13, 23);
      expect(targetProp.onTappedInvoked).toBe(true);
    });
  });

  describe("When dragging, the tabletop handler", () => {
    let targetProp;

    beforeEach(() => {
      targetProp = new FakeProp(10, 20);
      DragState.source = new FakeProp();
      DragState.source.acceptsDropValue = false;
      DragState.source.hitsRectangleValue = false;

      tabletop.surfaceLayerValue = [DragState.source, targetProp];
      targetProp.isCoveredValue = false;
      targetProp.onDroppedInvoked = false;
    });

    describe("invokes the target prop drop-handler", () => {
      xit("on a positive hit.", () => {
        targetProp.acceptsDropValue = true;
        DragState.prop = new FakeProp();
        tabletop.onPointerReleased(13, 23, DragState.prop);
        expect(targetProp.onDroppedInvoked).toBe(true);
      });

      xit("resets the dragging prop.", () => {
        tabletop.onPointerReleased(13, 23, DragState.prop);
        expect(DragState.prop).toBe(null);
      });
    });

    describe("does NOT invoke the target prop drop-handler when the target prop", () => {
      beforeEach(() => {
        // tabletop.pointerReleaseTarget = new FakeProp();
      });

      xit("is covered.", () => {
        DragState.prop = new FakeProp();
        DragState.prop.hitsRectangleValue = true;
        targetProp.isCovered = true;
        targetProp.acceptsDropValue = true;
        tabletop.onPointerReleased(13, 23, DragState.prop);
        expect(targetProp.onDroppedInvoked).toBe(false);
      });

      xit("doesn't accept the drop.", () => {
        DragState.prop = new FakeProp();
        DragState.prop.hitsRectangleValue = true;
        targetProp.acceptsDropValue = false;
        tabletop.onPointerReleased(13, 23, DragState.prop);
        expect(targetProp.onDroppedInvoked).toBe(false);
      });
    });
  });

  describe("pickup", () => {
    let prop;

    beforeEach(() => {
      prop = new FakeProp();
      prop.layer = tabletop.surfaceLayer;
      tabletop.surfaceLayer.push(prop);
    });

    it("notifies the prop owner, if any, that it's about to lose ownership.", () => {
      let owner = new FakeProp();
      prop.owner = owner;
      tabletop.pickUp(prop);
      expect(owner.onLosingCustodyLastArgument).toBe(prop);
      owner.onLosingCustodyLastArgument = null;
      prop.owner = null;
      tabletop.pickUp(prop);
      expect(owner.onLosingCustodyLastArgument).toBe(null);
    });

    it("clears owner, if any.", () => {
      tabletop.pickUp(prop);
      expect(prop.owner).toBe(null);
    });

    it("transfers the prop to the drag layer.", () => {
      prop.owner = new FakeProp();
      tabletop.pickUp(prop);
      expect(tabletop.surfaceLayer.includes(prop)).toBe(false);
      expect(tabletop.dragLayer.includes(prop)).toBe(true);
      expect(prop.layer).toBe(tabletop.dragLayer);
    });

    it("returns the picked-up prop.", () => {
      prop.layer = tabletop.surfaceLayer;
      prop.owner = null;
      expect(tabletop.pickUp(prop)).toBe(prop);
    });
  });

  describe("props property", () => {
    it("returns all props from all layers", () => {
      const tabletop = new Tabletop(mockHost, new CanvasElementProxy({ width: 600, height: 800 }));
      expect(tabletop.props).toEqual([]); 
      const prop1 = mockProp;
      tabletop.addProp(prop1, { layer: tabletop.surfaceLayer });
      expect(tabletop.props).toEqual([prop1]); 
      const prop2 = mockProp;
      tabletop.addProp(prop2, { layer: tabletop.handLayer });
      expect(tabletop.props).toEqual([prop1, prop2]); 
      const prop3 = mockProp;
      tabletop.addProp(prop3, { layer: tabletop.topLayer });
      expect(tabletop.props).toEqual([prop1, prop2, prop3]); 
    })
  });
});

class MockTabletopGame {}

// TODO Move to (non-HTML) tabletop tests!
// No need for HTML tests for this package since the Host is abstracted.

class OnLoadResult {
  listen(onData, { onError, onDone, cancelOnError } = {}) {}
}

class FakeProp2 extends FakeProp {
  constructor(anchorX = 0, anchorY = 0) {
    super();
    this.acceptsDropValue = false;
    this.hitsRectangleValue = true;
    this._anchorX = anchorX;
    this._anchorY = anchorY;

    this.isDraggable = false;
    this.owner = null;
    this.layer = null;
    this.onTappedInvoked = false;
    this.onDroppedInvoked = false;
    this.isEnabled = true;
    this.onLosingCustodyLastArgument = null;
    this.isVisibleValue = true;
  }

  get anchor() {
    return new Pixel(this._anchorX, this._anchorY);
  }

  get left() {
    return this.anchor.x;
  }

  get top() {
    return this.anchor.y;
  }

  get isVisible() {
    return this.isVisibleValue;
  }

  computeExtent() {
    return new PixelRectangle(this.left, this.top, this.width, this.height);
  }

  containsPixel(pixel) {
    return true;
  }

  /** @override */
  async onTapped(dx, dy) {
    this.onTappedInvoked = true;
    return Promise.resolve(true);
  }

  acceptsDrop(prop) {
    return this.acceptsDropValue;
  }

  onDropped(prop) {
    this.onDroppedInvoked = true;
  }

  hitsRectangle(target, overlap = 0.25) {
    return this.hitsRectangleValue;
  }

  isSelectableAt(offset) {
    return true;
  }

  onPressed(dx, dy) {
    return true;
  }

  hide() {}

  show() {}

  addChild(prop) {
    return prop;
  }

  onLosingCustody(prop) {
    this.onLosingCustodyLastArgument = prop;
  }
}

let surface = document.createElement('canvas');
surface.width = 600;
surface.height = 800;describe("Tabletop", () => {
  beforeEach(() => {
    // mockHostDocument = new MockHostDocument();
    // mockHostDocument.createElement = jasmine.createSpy('createElement').and.callFake((tagName) => {
    //   if (tagName === 'img') return new ImageElementProxy();
    //   return document.createElement(tagName);
    // });
    // mockHostDocument.getElementById = jasmine.createSpy('getElementById').and.returnValue({});
    
    // spyOnProperty(mockHost, 'hostDocument', 'get').and.returnValue(mockHostDocument);
    
    // tabletop = new TestableTabletop(mockHost, surface);
    // tabletop.surfaceLayer = [];
    // tabletop.handLayer = [];
    // tabletop.topLayer = [];
    // tabletop.pointerReleaseTarget = null;
  });

  describe("Get", () => {
    it("portrait mode is true if aspect ratio (w/h) is <= 1.0", () => {
      let canvas1 = document.createElement('canvas');
      canvas1.width = 600;
      canvas1.height = 800;
      expect(new TestableTabletop(mockHost, canvas1).isPortraitMode).toBe(true);

      let canvas2 = document.createElement('canvas');
      canvas2.width = 800;
      canvas2.height = 600;
      expect(new TestableTabletop(mockHost, canvas2).isPortraitMode).toBe(false);

      let canvas3 = document.createElement('canvas');
      canvas3.width = 500;
      canvas3.height = 500;
      expect(new TestableTabletop(mockHost, canvas3).isPortraitMode).toBe(true);
    });
  });

  describe("Hovering", () => {
    let prop;

    beforeEach(() => {
      prop = new FakeProp2();
      tabletop.surfaceLayerValue = [prop];
    });

    // Skipped test translated to Jasmine 'xit'
    xit("over a selectable prop changes to pointer cursor.", () => {
      tabletop.onPointerMoved(0, 0);
      expect(surface.style.cursor).toBe('pointer');
    });

    xit("over an un-selectable prop does NOT change the cursor.", () => {
      surface.style.cursor = 'something else';
      prop.isVisibleValue = false;
      tabletop.onPointerMoved(0, 0);
      expect(surface.style.cursor).toBe('default');
    });
  });

  describe("[open] will continue with a default tablecloth when [tableclothUrl]", () => {
    let mockGame;

    beforeEach(() => {
      mockGame = new MockTabletopGame();
      spyOnProperty(mockGame, 'columnsRequired', 'get').and.returnValue(4);
      spyOnProperty(mockGame, 'rowsRequired', 'get').and.returnValue(5);
      spyOnProperty(mockGame, 'gutter', 'get').and.returnValue(1);
      mockGame.start = jasmine.createSpy('start');
    });

    // Skipped test translated to Jasmine 'xit'
    xit("is null.", () => {
      tabletop.open(mockGame);
      expect(mockGame.start).toHaveBeenCalledTimes(1);
    });

    // Skipped test translated to Jasmine 'xit'
    xit("is not available.", () => {
      tabletop.open(mockGame, { tableclothUrl: "invalid URL" });
      expect(mockGame.start).toHaveBeenCalledTimes(1);
    });
  });

  xit("When pressed on a prop, set the prop as the target for the release event.", () => {
    let prop = new FakeProp2(10, 20);
    tabletop.surfaceLayer = [prop];
    tabletop.onPointerPressed(5, 10);
    expect(tabletop.pointerReleaseTarget).toBe(prop);
  });
});

class ImageElementProxy {
  constructor() {
    this.src = '';
    this.width = 0;
    this.height = 0;
  }

  onLoad(event) {
    return new OnLoadResult();
  }
}
