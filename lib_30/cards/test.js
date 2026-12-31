import { Pixel, Placement, Prop, Seat, Tabletop } from './tabletop/tabletop.js';

import {
  CardCollection,
  CardDeck,
  CardImageCache,
  CardPile,
  CardProp,
  CICM,
  fanned,
  FannedPile,
  RankBuildOrder,
  SquaredPile,
  SuitBuildRule
} from './cards.js';

const _AC =  1, _2C =  2, _3C =  3, _4C =  4, _5C =  5, _6C =  6, _7C =  7, _8C =  8, _9C =  9, _TC = 10, _JC = 11, _QC = 12, _KC = 13; // Clubs
const _AD = 14, _2D = 15, _3D = 16, _4D = 17, _5D = 18, _6D = 19, _7D = 20, _8D = 21, _9D = 22, _TD = 23, _JD = 24, _QD = 25, _KD = 26; // Diamonds
const _AH = 27, _2H = 28, _3H = 29, _4H = 30, _5H = 31, _6H = 32, _7H = 33, _8H = 34, _9H = 35, _TH = 36, _JH = 37, _QH = 38, _KH = 39; // Hearts
const _AS = 40, _2S = 41, _3S = 42, _4S = 43, _5S = 44, _6S = 45, _7S = 46, _8S = 47, _9S = 48, _TS = 49, _JS = 50, _QS = 51, _KS = 52; // Spades
const ANY_TOKEN = _AS;

const mockFactory = {};

class TestableCardPile extends CardPile {
  constructor(tabletop, {
    capacity = 52,
    rankBuildOrder = RankBuildOrder.none,
    suitBuildRule = SuitBuildRule.none,
    fan = fanned.none
  } = {}) {
    super(tabletop, { capacity, rankBuildOrder, suitBuildRule, fan });
    this.onEmptiedWasInvoked = false;
    this.acceptsCard = null;
    this.coveredValue = false;
    this.canDragCardAtResult = false;
    this.canDragUnitAtResult = false;
  }

  onEmptied() {
    this.onEmptiedWasInvoked = true;
  }

  accepts(token) {
    if (this.acceptsCard !== null) {
      return token === this.acceptsCard;
    }
    return super.accepts(token);
  }

  get isCovered() {
    return this.coveredValue;
  }

  canDragCardAt(nth) {
    return this.canDragCardAtResult;
  }

  canDragUnitAt(nth) {
    return this.canDragUnitAtResult;
  }
}

class TestableTabletop extends Tabletop {
  constructor(host, surface) {
    super(host, surface);
    this._surfaceLayer = [];
    this._handLayer = [];
    this._topLayer = [];
    this._dragLayer = [];
  }

  get surfaceLayer() { return this._surfaceLayer; }
  set surfaceLayer(val) { this._surfaceLayer = val; }
  get handLayer() { return this._handLayer; }
  get topLayer() { return this._topLayer; }
  get dragLayer() { return this._dragLayer; }

  addProp(prop) {
    this._surfaceLayer.push(prop);
  }

  renderRectangle(rectangle) {
    return {};
  }
}

class _DummyCardProp extends CardProp {
  constructor(tabletop, token, { faceup = false } = {}) {
    super(tabletop, token, { faceup: faceup });
  }
}

let mockTabletop = {
  refreshRectangle: jasmine.createSpy('refreshRectangle')
};

beforeEach(() => {
  CardImageCache.instance = {
    currentWidth: 40,
    currentHeight: 50
  };
});

describe("Card Pile Tests", () => {
  let uut;

  beforeEach(() => {
    uut = new TestableCardPile(mockTabletop);
  });

  describe("Pile of cards", () => {
    it("default named arguments", () => {
      expect(uut.capacity).toBe(52);
      expect(uut.emptyHintText).toBeNull();
      expect(uut.starterTokens).toEqual(new Set());
      expect(uut.rankBuildOrder).toBe(RankBuildOrder.none);
      expect(uut.suitBuildRule).toBe(SuitBuildRule.none);
    });

    describe("is", () => {
      it("empty when it has no cards", () => {
        expect(uut.isEmpty).toBe(true);
        expect(!uut.isEmpty).toBe(false);
      });

      describe("not", () => {
        it("empty when it has cards", () => {
          uut.addCard(anyCard);
          expect(uut.isEmpty).toBe(false);
          expect(!uut.isEmpty).toBe(true);
        });
      });
    });

    describe("Card pile behavior:", () => {
      let uutBehavior;

      describe("if empty:", () => {
        beforeEach(() => {
          uutBehavior = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.none,
            suitBuildRule: SuitBuildRule.none
          });
          uutBehavior.starterTokens = new Set();
        });

        it("pile only accepts starter cards, if any", () => {
          expect(uutBehavior.accepts(anyCard)).toBe(false);
          uutBehavior.starterTokens = new Set([_2D, _JH]);
          expect(uutBehavior.accepts(_JC)).withContext("not a starter card").toBe(false);
          expect(uutBehavior.accepts(_JH)).withContext("is a starter card").toBe(true);
        });
      });

      describe("if not empty:", () => {
        beforeEach(() => {
          uutBehavior = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.none,
            suitBuildRule: SuitBuildRule.none
          });
          uutBehavior.starterTokens = new Set();
        });

        it("top card must be face-up", () => {
          uutBehavior.addCard(anyCard, { faceup: false });
          expect(uutBehavior.accepts(anyCard)).withContext("top card is not faceup").toBe(false);
        });

        it("in descending rank order", () => {
          uutBehavior = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.descending,
            suitBuildRule: SuitBuildRule.any
          });
          uutBehavior.addCard(_KS, { faceup: true });
          expect(uutBehavior.accepts(_QH)).toBe(true);
          expect(uutBehavior.accepts(_JC)).withContext("not in descending rank order").toBe(false);
        });

        it("in ascending rank order", () => {
          uutBehavior = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.ascending
          });
          uutBehavior.addCard(_2S, { faceup: true });
          expect(uutBehavior.accepts(_3D)).toBe(true);
          expect(uutBehavior.accepts(_4D)).withContext("not in ascending rank order").toBe(false);
        });

        it("in alternating colors", () => {
          uutBehavior = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.descending,
            suitBuildRule: SuitBuildRule.alternatingColors
          });
          uutBehavior.addCard(_8C, { faceup: true });
          expect(uutBehavior.accepts(_7D)).withContext("correct color").toBe(true);
          expect(uutBehavior.accepts(_7S)).withContext("wrong color").toBe(false);
        });

        it("in matching suit", () => {
          const matchingUut = new TestableCardPile(mockTabletop, {
            rankBuildOrder: RankBuildOrder.descending,
            suitBuildRule: SuitBuildRule.matching
          });
          matchingUut.addCard(_JH, { faceup: true });
          expect(matchingUut.accepts(_TH)).withContext("correct suit").toBe(true);
          expect(matchingUut.accepts(_TC)).withContext("wrong suit").toBe(false);
        });
      });
    });

    describe("should", () => {
      it("not show a marker by default", () => {
        expect(uut.showFootprint).toBe(false);
      });

      describe("be", () => {
        it("disabled when empty", () => {
          expect(uut.isEnabled).toBe(false);
        });

        it("disabled when not empty", () => {
          uut.addCard(anyCard);
          expect(uut.isEnabled).toBe(false);
        });
      });
    });

    describe("has ace up", () => {
      it("is false if pile is empty", () => {
        expect(new TestableCardPile(mockTabletop).hasAceUp).toBe(false);
      });
    });

    describe("topCard", () => {
      it("throws if pile is empty", () => {
        expect(() => uut.topCard).toThrowError(Error);
      });

      it("returns top card in the pile", () => {
        uut.addCard(_6C);
        uut.addCard(_AS);
        expect(uut.topCard.token).toBe(_AS  );
      });
    });

    it("offset to next card", () => {
      expect(uut.nextCardOffset).toEqual(new Pixel(0, 0));
      uut.spacingX = 10;
      uut.spacingY = 20;
      uut.addCard(_3D);
      uut.addCard(_3D);
      expect(uut.nextCardOffset).toEqual(new Pixel(20, 40));
    });

    it("Cards can be added facedown", () => {
      uut.addCard(anyCard, { faceup: false });
      expect(uut.cards[0].isFacedown).toBe(true);
    });

    xdescribe("accepts", () => {
      describe("a dropped", () => {
        it("card prop", () => {
          uut.acceptsCard = anyCard;
          expect(uut.acceptsDrop(new CardProp(jasmine.createSpyObj('Tabletop', []), anyCard))).toBe(true);
        });

        it("pile of cards based on the bottom card", () => {
          const bottomCard = _5D;
          uut.acceptsCard = bottomCard;
          const dropped = new FannedPile(jasmine.createSpyObj('Tabletop', []));
          dropped.addCard(bottomCard);
          dropped.addCard(anyCard);
          expect(uut.acceptsDrop(dropped)).toBe(true);
        });
      });

      it("single card prop drops", () => {
        expect(new TestableCardPile(mockTabletop).acceptsDrop(jasmine.createSpyObj('Prop', []))).toBe(false);
      });
    });

    it("get nth card", () => {
      const pile = new TestableCardPile(mockTabletop);
      const c = _3D;
      pile.addCard(c);
      expect(pile.getCardAt(1).token).toBe(c);
      const d = _KS;
      pile.addCard(d);
      expect(pile.getCardAt(2).token).toBe(d);
    });

    it("flip an empty pile", () => {
      const pile = new TestableCardPile(mockTabletop);
      pile.flip();
      expect(pile.count).toBe(0);
    });

    it("flip a pile with a single card", () => {
      const pile = new TestableCardPile(mockTabletop);
      pile.addCard(_3D, { faceup: true });
      pile.flip();
      expect(pile.getCardAt(1).isFacedown).toBe(true);
      pile.flip();
      expect(pile.getCardAt(1).isFacedown).toBe(false);
    });

    it("flip a pile with more than 1 card", () => {
      const pile = new TestableCardPile(mockTabletop);
      pile.addCard(_3D, { faceup: true });
      pile.addCard(_4D, { faceup: true });
      pile.addCard(_5S, { faceup: true });
      pile.flip();
      expect(pile.getCardAt(1).isFacedown).toBe(true);
      expect(pile.getCardAt(3).isFacedown).toBe(true);
    });

    describe("invokes onEmptied when the", () => {
      beforeEach(() => {
        uut.onEmptiedWasInvoked = false;
      });

      it("last card is removed", () => {
        uut.addCard(anyCard);
        uut.addCard(anyCard);
        uut.removeTopCard();
        expect(uut.onEmptiedWasInvoked).toBe(false);
        uut.removeTopCard();
        expect(uut.onEmptiedWasInvoked).toBe(true);
      });

      describe("whole pile", () => {
        beforeEach(() => {
          uut.onEmptiedWasInvoked = false;
        });

        it("is cleared", () => {
          uut.addCard(anyCard);
          uut.addCard(anyCard);
          uut.snapDiscard();
          expect(uut.onEmptiedWasInvoked).toBe(true);
        });

        it("is cleared and not already empty", () => {
          uut.snapDiscard();
          uut.snapDiscard();
          expect(uut.onEmptiedWasInvoked).toBe(false);
        });
      });
    });

    describe("is selectable if", () => {
      it("it is the top card in the pile", () => {
        uut.addCard(_AC);
        expect(uut.canSelectCardAt(uut.count)).toBe(true);
      });

      it("CARD at position is draggable", () => {
        uut.addCard(_AS);
        uut.canDragCardAtResult = true;
        expect(uut.canSelectCardAt(1)).toBe(true);
      });

      it("UNIT at position is draggable", () => {
        uut.addCard(_AS);
        uut.canDragCardAtResult = false;
        uut.canDragUnitAtResult = true;
        expect(uut.canSelectCardAt(1)).toBe(true);
      });
    });
  });

  describe("Should these be Tabletop tests?:", () => {
    it("snap to pile transfers all cards in order to the target pile", () => {
      const source = new TestableCardPile(mockTabletop);
      source.addCard(_JH);
      source.addCard(_AD);
      source.addCard(_6C);
      const target = new TestableCardPile(mockTabletop);
      source.snapToPile(target);
      expect(source.count).toBe(0);
      expect(target.count).toBe(3);
      expect(target.getCardAt(1).token).toBe(_JH);
      expect(target.getCardAt(3).token).toBe(_6C);
    });

    xdescribe("merge", () => {
      let mockHost;
      let mockSurface;
      let tabletop;
      let mergeUut;
      let cardProp;

      beforeEach(() => {
        mockHost = jasmine.createSpyObj('Host', []);
        mockSurface = { draggable: false };
        tabletop = new TestableTabletop(mockHost, mockSurface);
        tabletop.surfaceLayer = []; 
        mergeUut = new TestableCardPile(mockTabletop);
        tabletop.addProp(mergeUut);
        cardProp = new CardProp(tabletop, _3D);
        tabletop.addProp(cardProp);
      });

      it("transfers the card to the top of the pile", async () => {
        await mergeUut.merge(cardProp);
        expect(mergeUut.topCard.token).toBe(_3D);
        expect(tabletop.surfaceLayer.length).toBe(1);
      });
    });
  });
});

class TestableProp extends Prop {
  constructor(tabletop, width = 0, height = 0) {
    super(tabletop, { width: width, height: height });
    this.onEnabledInvocations = [];
    this.onDisabledInvocations = [];
    this._onShowingWasCalled = false;
    this._onShownWasCalled = false;
    this.onHidingWasCalled = false;
    this.onHiddenWasCalled = false;
    this._refreshWasCalled = false;
  }

  onEnabled() {
    this.onEnabledInvocations.push(null);
    super.onEnabled();
  }

  onDisabled() {
    this.onDisabledInvocations.push(null);
    super.onDisabled();
  }

  onShowing() {
    super.onShowing();
    this._onShowingWasCalled = true;
  }
  
  get onShowingWasCalled() {
    return this._onShowingWasCalled;
  }
  
  onShown() {
    super.onShown();
    this._onShownWasCalled = true;
  }
  
  get onShownWasCalled() {
    return this._onShownWasCalled;
  }

  onHiding() {
    super.onHiding();
    this.onHidingWasCalled = true;
  }  

  onHidden() {
    super.onHidden();
    this.onHiddenWasCalled = true;
  }

  refresh() {
    this._refreshWasCalled = true;
  }
  
  get refreshWasCalled() {
    return this._refreshWasCalled;
  }
}

const anyCard = _5D;

class TestableCardPropCollection extends CardCollection {
  constructor(tabletop) {
    super(tabletop);
  }

  render(ctx, dx, dy) {
    // Override to prevent actual rendering in tests
  }
}

describe("Card Prop Collection Tests", () => {
  let uut;

  beforeEach(() => {
    uut = new TestableCardPropCollection(mockTabletop);
  });

  describe("A collection of card props (a pile of cards)", () => {
    it("defaults", () => {
      expect(uut.capacity).toBe(52);
      expect(uut.spacingX).toBe(0);
      expect(uut.spacingY).toBe(0);
    });

    it("accepts cards up to capacity", () => {
      uut.capacity = 2;
      expect(uut.accepts(anyCard)).toBe(true);
      uut.addCard(anyCard);
      expect(uut.accepts(anyCard)).toBe(true);
      uut.addCard(anyCard);
      expect(uut.accepts(anyCard)).withContext("Pile is at capacity").toBe(false);
    });

    it("tokens returns a list of card tokens", () => {
      expect(uut.tokens.length).withContext('Returns 0 length list when empty.').toBe(0);
      uut.children.push(new _DummyCardProp(mockTabletop, _KC));
      expect(uut.tokens.length).toBe(1);
      uut.children.push(new _DummyCardProp(mockTabletop, _AD));
      uut.children.push(new _DummyCardProp(mockTabletop, _3H));
      expect(uut.tokens[uut.tokens.length - 1]).toBe(_3H);
    });

    it("can select any faceup card.", () => {
      let cardProp = new _DummyCardProp(mockTabletop, anyCard, { faceup: true });
      uut.children.push(cardProp);
      expect(uut.canDragCardAt(1)).toBe(true);
      cardProp.faceup = false;
      expect(uut.canDragCardAt(1)).toBe(false);
    });
  });

  describe("child metrics", () => {
    beforeEach(() => {
      uut.spacingX = 1;
      uut.spacingY = 2;
      uut.children.push({});
      uut.children.push({});
      uut.children.push({});
    });

    describe("when facing", () => {
      it("south (default).", () => {
        uut.facing = Seat.south;
        expect(uut.getSlotDX(2)).withContext('X coordinate should be offset from left edge.').toBe(0 + 1 + 1);
        expect(uut.getSlotDY(2)).withContext('Y coordinate should be offset from top edge.').toBe(0 + 2 + 2);
      });

      it("north.", () => {
        uut.facing = Seat.north;
        expect(uut.getSlotDX(0)).withContext('X coordinate should be offset from right edge.').toBe(0 + 1 + 1);
        expect(uut.getSlotDY(0)).withContext('Y coordinate should be offset from bottom edge.').toBe(0 + 2 + 2);
      });
    });
  });

  describe("Adopting a prop", () => {
    let parent;
    let adoptee;

    beforeEach(() => {
      parent = new TestableCardPropCollection(mockTabletop);
      adoptee = new TestableProp(mockTabletop);
    });

    it("resets the owner and layer of the adoptee.", () => {
      let surfaceLayerMock = [];
      
      parent.owner = {};
      parent.layer = surfaceLayerMock;
      adoptee.layer = [];
      
      parent.adopt(adoptee);
      expect(adoptee.owner).toBe(parent);
      expect(adoptee.layer).toBe(surfaceLayerMock);
    });

    it("returns the adoptee.", () => {
      expect(parent.adopt(adoptee)).toBe(adoptee);
    });
  });
});

class TestableCardDeck extends CardDeck {
  constructor(tabletop, {packs = 1} = {}) {
    super(tabletop, {packCount: packs});
  }

  addBadge(badge, where = Placement.middleCenter) {
    return badge;
  }
}

describe("Deck prop:", () => {
  it("contains 52 facedown cards by default", () => {
    let deck = new TestableCardDeck(mockTabletop);
    expect(deck.count).toBe(52);
    expect(deck.children.every((e) => e.isFacedown)).toBe(true);
  });

  it("contains 52 cards per pack", () => {
    let deck = new TestableCardDeck(mockTabletop, { packs: 4 });
    expect(deck.count).toBe(208);
  });

  it("reset clears the deck before adding cards", () => {
    let deck = new TestableCardDeck(mockTabletop);
    deck.reset();
    expect(deck.count).toBe(52);
  });

  it("does not accept card drop when not at capacity.", () => {
    let deck = new TestableCardDeck(mockTabletop);
    deck.removeTopCard();
    expect(deck.accepts(anyCard)).toBe(false);
  });
});

class TestableSquaredPile extends SquaredPile {
  constructor(tabletop) {
    super(tabletop);
  }

  addBadge(badge, where = Placement.middleCenter) {
    return badge;
  }
}

describe("Squared-pile:", () => {
  let uut;

  beforeEach(() => {
    uut = new TestableSquaredPile(mockTabletop);
  });

  it("default named arguments", () => {
    expect(uut.capacity).toBe(52);
    expect(uut.emptyHintText).toBe(null);
    expect(uut.starterTokens).toEqual(new Set());
    expect(uut.rankBuildOrder).toBe(RankBuildOrder.none);
    expect(uut.suitBuildRule).toBe(SuitBuildRule.any);
  });

  it("is always the width and height of a single card", () => {
    expect(uut.width).toBe(CICM.width);
    expect(uut.height).toBe(CICM.height);
  });
});

const mockCardImageCache = { 
  currentWidth: 40,
  currentHeight: 50
};

describe("Card Prop:", () => {
  beforeEach(() => {
    CardImageCache.instance = mockCardImageCache;
  });

  describe("must be initialized with", () => {
    it("a card token.", () => {
      let prop = new CardProp(mockTabletop, _JH);
      expect(prop.rank).toBe(11);
      expect(prop.suit).toBe(2);
      expect(prop.isFacedown).toBe(true);
    });

    it("an optional faceup state.", () => {
      let prop = new CardProp(mockTabletop, ANY_TOKEN, { faceup: true });
      expect(prop.isFaceup).toBe(true);
    });
  });

  describe("PROPERTY:", () => {
    let prop;

    beforeEach(() => {
      prop = new CardProp(mockTabletop, ANY_TOKEN);
    });

    describe("is, by default,", () => {
      it("facedown.", () => {
        expect(prop.isFacedown).toBe(true);
      });

      it("always the width and height of a single card.", () => {
        expect(prop.width).toBe(CICM.width);
        expect(prop.height).toBe(CICM.height);
      });
    });

    it("faceup property.", () => {
      prop.faceup = true;
      expect(prop.isFaceup).toBe(true);
      prop.faceup = false;
      expect(prop.isFacedown).toBe(true);
    });
  });

  describe("METHOD:", () => {
    it("flip.", () => {
      let prop = new CardProp(mockTabletop, ANY_TOKEN);
      prop.flip();
      expect(prop.isFaceup).toBe(true);
    });
  });
});

describe("Card Image Cache: Set current width", () => {
  let uut;
  
  beforeEach(() => {
    mockFactory.createBackImage = jasmine.createSpy('createBackImage').and.returnValue({}),
    uut = new CardImageCache(mockFactory, 100);
  });
  
  it("does *not* clear the cache if new width = current width.", () => {
    uut.resetImageWidth(50);
    uut.getFacedownImage();
    uut.resetImageWidth(50);
    uut.getFacedownImage();
    expect(mockFactory.createBackImage).toHaveBeenCalledTimes(1);
  });

  it("clears the cache if new width != current width.", () => {
    uut.resetImageWidth(50);
    uut.getFacedownImage();
    uut.resetImageWidth(60);
    uut.getFacedownImage();
    expect(mockFactory.createBackImage).toHaveBeenCalledTimes(2);
  });
});

class TestableFannedPile extends FannedPile {
  constructor(tabletop) {
    super(tabletop);
    this.coveredValue = false;
    this.isSelectableAtResult = null;
    this.canSelectCardAtResult = false;
  }

  get cardDX() {
    return 1;
  }

  get cardDY() {
    return 2;
  }

  get isCovered() {
    return this.coveredValue;
  }

  containsPixel(pixel) {
    return true;
  }

  isSelectableAt(offset) {
    return this.isSelectableAtResult !== null ? this.isSelectableAtResult : super.isSelectableAt(offset);
  }

  canSelectCardAt(nth) {
    return this.canSelectCardAtResult;
  }

  render(ctx, dx, dy) {
    // Override to prevent rendering in tests
  }
}

describe("Fanned-pile prop", () => {
  let uut;

  beforeEach(() => {
    CardImageCache.instance = mockCardImageCache;
    uut = new TestableFannedPile(mockTabletop);
    uut.spacingX = 5;
    uut.spacingY = 6;
  });

  describe("card layout should reflect", () => {
    beforeEach(() => {
      uut.coveredValue = false;
    });

    // These need a mocked CICM or override getMetrics before it will work
    // Then again, are these tests necessary since this is visual only!

    xit("spacing between facedown cards.", () => {
      uut.addCard(anyCard);
      expect(uut.computeCardAnchorX(1)).toBe(0);
      expect(uut.computeCardAnchorY(1)).toBe(0);
      uut.addCard(anyCard);
      expect(uut.computeCardAnchorX(2)).toBe(0 + 1);
      expect(uut.computeCardAnchorY(2)).toBe(0 + 2);
    });

    xit("spacing between faceup cards.", () => {
      uut.spacingX = 5;
      uut.spacingY = 6;
      uut.addCard(anyCard);
      uut.addCard(anyCard);
      uut.addCard(anyCard, { faceup: true });
      uut.addCard(anyCard, { faceup: true });
      expect(uut.computeCardAnchorX(4)).toBe(0 + 1 + 1 + 5);
      expect(uut.computeCardAnchorY(4)).toBe(0 + 2 + 2 + 6);
    });

    xit("is selectable if ...", () => {
      mockTabletop.addPropAtXY(uut, 10, 10);
      uut.isSelectableAtResult = null;
      uut.canSelectCardAtResult = true;
      expect(uut.isSelectableAt(new Point(20, 20))).toBe(true);
    });
  });
});
