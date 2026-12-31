import {
  Bid,
  doubled,
  EAST, NORTH,
  notDoubled,
  redoubled,
  rel,
  SOUTH,
  theContract,
  TrumpSuit,
  turboState,
  WEST
} from 'https://cdn.jsdelivr.net/gh/tdmurtmub/turbo_bridge_js@0.0.0/turbo_bridge.min.js'; // remote

import { Scorekeeper } from "./score_keeper.js";

import {
  _makeAuctionDisplayItem,
  _makeBidDisplayItem,
  _X_AUTO_BID, _X_GOD_MODE,
  handName,
  makeContractLabelHtml, makeContractSummaryHtml
} from "./bridge.js";


const _AC =  1, _2C =  2, _3C =  3, _4C =  4, _5C =  5, _6C =  6, _7C =  7, _8C =  8, _9C =  9, _TC = 10, _JC = 11, _QC = 12, _KC = 13; // Clubs
const _AD = 14, _2D = 15, _3D = 16, _4D = 17, _5D = 18, _6D = 19, _7D = 20, _8D = 21, _9D = 22, _TD = 23, _JD = 24, _QD = 25, _KD = 26; // Diamonds
const _AH = 27, _2H = 28, _3H = 29, _4H = 30, _5H = 31, _6H = 32, _7H = 33, _8H = 34, _9H = 35, _TH = 36, _JH = 37, _QH = 38, _KH = 39; // Hearts
const _AS = 40, _2S = 41, _3S = 42, _4S = 43, _5S = 44, _6S = 45, _7S = 46, _8S = 47, _9S = 48, _TS = 49, _JS = 50, _QS = 51, _KS = 52; // Spades

describe("!!! DIAGNOSTICS !!!", () => {
  it("Default diagnostic settings for a production build!", () => {
    expect(_X_AUTO_BID).toBe(false);
    expect(_X_GOD_MODE).toBe(false);
  });
});

describe("Tabletop Bridge Support", () => {
  it("End hand message.", () => {
    function nextHandResult(aDummy, aLevel, aTrump, aDblStatus, nTricksWon) {
      theContract.level = aLevel;
      theContract.trump = aTrump;
      turboState.theDoubledStatus = aDblStatus;
      turboState.theDummy = aDummy;
      rel.tricksWonByDeclarer = nTricksWon;
    }

    function freshHandResult(aDummy, aLevel, aTrump, aDblStatus, nTricksWon) {
      nextHandResult(aDummy, aLevel, aTrump, aDblStatus, nTricksWon);
    }

    freshHandResult(NORTH, 3, TrumpSuit.noTrump, 0, 9);
    expect(makeContractSummaryHtml(false, true)).toBe('N/S made the contract and Game.');
    
    freshHandResult(NORTH, 3, TrumpSuit.noTrump, 0, 9);
    nextHandResult(SOUTH, 4, TrumpSuit.spade, 0, 10);
    expect(makeContractSummaryHtml(true, true)).toBe('N/S made the contract and the Rubber.');
  });
  
  describe("Contract label", () => {
    it("text format.", () => {
      expect(makeContractLabelHtml(EAST, new Bid(3, TrumpSuit.diamond), doubled, 9)).toBe('E/W 3 <span class="html_suit_red">♦</span> doubled');
      expect(makeContractLabelHtml(SOUTH, new Bid(4, TrumpSuit.noTrump), redoubled, 9)).toBe('N/S 4 NT redoubled (down 1)');
      expect(makeContractLabelHtml(SOUTH, new Bid(4, TrumpSuit.noTrump), redoubled, 11)).toBe('N/S 4 NT redoubled (up 1)');
    });
  });
});

const Team = Object.freeze({
  we: "we",
  they: "they"
});

describe("Score Keeper", () => {
  let keeper;

  beforeEach(() => {
    keeper = new Scorekeeper();
  });

  it("from stream must handle null input.", () => {
    expect(keeper.fromStream(null).toStream()).toBe('');
  });

  describe("game is over when", () => {
    
    it("WE have won best 2 out of 3 games.", () => {
      keeper.clear();
      keeper.addHand(Team.we, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(false);
      
      keeper.addHand(Team.they, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(false);
      
      keeper.addHand(Team.we, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(true);
    });

    it("THEY have won best 2 out of 3 games.", () => {
      keeper.clear();
      keeper.addHand(Team.they, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(false);
      
      keeper.addHand(Team.we, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(false);
      
      keeper.addHand(Team.they, 3, TrumpSuit.noTrump, notDoubled, 13);
      expect(keeper.isGameOver).toBe(true);
    });

    describe("either have won best 2 out of 3 games with multiple hands", () => {
      
      it("in minor suits (CLUB, DIAMOND).", () => {
        keeper.clear();
        keeper.addHand(Team.we, 3, TrumpSuit.noTrump, notDoubled, 13); // WE win Game #1
        keeper.addHand(Team.we, 1, TrumpSuit.club, notDoubled, 13);    // WE came up short, but not 0, on Game #2
        keeper.addHand(Team.they, 3, TrumpSuit.noTrump, notDoubled, 13); // THEY win Game #2
        keeper.addHand(Team.we, 4, TrumpSuit.club, notDoubled, 13);    // 5 minor suits are needed for game
        expect(keeper.isGameOver).toBe(false);
        
        keeper.addHand(Team.we, 1, TrumpSuit.club, notDoubled, 13);    // WE win Game #3
        expect(keeper.isGameOver).toBe(true);
      });

      it("in major suits (HEART, SPADE).", () => {
        keeper.clear();
        keeper.addHand(Team.we, 3, TrumpSuit.noTrump, notDoubled, 13);
        keeper.addHand(Team.they, 3, TrumpSuit.noTrump, notDoubled, 13);
        keeper.addHand(Team.we, 3, TrumpSuit.spade, notDoubled, 13);   // 4 major suits are needed for game
        expect(keeper.isGameOver).toBe(false);
        
        keeper.addHand(Team.we, 1, TrumpSuit.heart, notDoubled, 13);
        expect(keeper.isGameOver).toBe(true);
      });

      it("not made.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 11);
        keeper.addHand(Team.we, 4, TrumpSuit.heart, notDoubled, 9);
        expect(keeper.isGameOver).toBe(false);
      });

      it("doubled for minor suits.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 3, TrumpSuit.club, doubled, 9);
        expect(keeper.isGameOver).toBe(true);
      });

      it("doubled for major suits.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 2, TrumpSuit.heart, doubled, 8);
        expect(keeper.isGameOver).toBe(true);
      });

      it("doubled for no-trump.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 2, TrumpSuit.noTrump, doubled, 8);
        expect(keeper.isGameOver).toBe(true);
      });

      it("redoubled for minor suits.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 2, TrumpSuit.diamond, redoubled, 8);
        expect(keeper.isGameOver).toBe(true);
      });

      it("redoubled for major suits.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 1, TrumpSuit.spade, redoubled, 8);
        expect(keeper.isGameOver).toBe(true);
      });

      it("redoubled for no-trump.", () => {
        keeper.clear();
        keeper.addHand(Team.we, 5, TrumpSuit.club, notDoubled, 13);
        keeper.addHand(Team.we, 1, TrumpSuit.noTrump, redoubled, 8);
        expect(keeper.isGameOver).toBe(true);
      });
    });
  });
});

describe('Convert a bid to HTML text for display', () => {
  describe('level 0 bids (calls)', () => {
    it('formats a Pass bid', () => {
      const bid = { level: 0, isPass: true, isDouble: false };
      expect(_makeBidDisplayItem(NORTH, bid)).toBe('N&nbsp;Pass');
    });

    it('formats a Double bid', () => {
      const bid = { level: 0, isPass: false, isDouble: true };
      expect(_makeBidDisplayItem(EAST, bid)).toBe('E&nbsp;Dbl');
    });

    it('formats a Redouble bid when neither Pass nor Double is true', () => {
      const bid = { level: 0, isPass: false, isDouble: false };
      expect(_makeBidDisplayItem(SOUTH, bid)).toBe('S&nbsp;RDbl');
    });

    it('prioritizes Pass over Double if both flags are true', () => {
      const bid = { level: 0, isPass: true, isDouble: true };
      expect(_makeBidDisplayItem(WEST, bid)).toBe('W&nbsp;Pass');
    });
  });

  describe('non-zero level bids', () => {
    it('formats a No Trump bid', () => {
      const bid = { level: 3, trump: TrumpSuit.noTrump };
      expect(_makeBidDisplayItem(NORTH, bid)).toBe('N&nbsp;3NT');
    });

    it('formats Hearts with the html_suit_red class', () => {
      const bid = { level: 4, trump: TrumpSuit.heart };
      expect(_makeBidDisplayItem(EAST, bid)).toBe(
        `E&nbsp;4<span class="html_suit_red">${getTokenSuitGlyph(TrumpSuit.heart)}</span>`
      );
    });

    it('formats Diamonds with the html_suit_red class', () => {
      const bid = { level: 1, trump: TrumpSuit.diamond };
      expect(_makeBidDisplayItem(SOUTH, bid)).toBe(
        `S&nbsp;1<span class="html_suit_red">${getTokenSuitGlyph(TrumpSuit.diamond)}</span>`
      );
    });

    it('formats Clubs with the html_suit_black class', () => {
      const bid = { level: 2, trump: TrumpSuit.club };
      expect(_makeBidDisplayItem(WEST, bid)).toBe(
        `W&nbsp;2<span class="html_suit_black">${getTokenSuitGlyph(TrumpSuit.club)}</span>`
      );
    });

    it('formats Spades with the html_suit_black class', () => {
      const bid = { level: 7, trump: TrumpSuit.spade };
      expect(_makeBidDisplayItem(NORTH, bid)).toBe(
        `N&nbsp;7<span class="html_suit_black">${getTokenSuitGlyph(TrumpSuit.spade)}</span>`
      );
    });
  });
});

describe('Convert a Bid to an Auction Display Item', () => {
  describe('seat formatting and bolding', () => {
    it('wraps NORTH and SOUTH bids in <b> tags', () => {
      const bid = { level: 0, isPass: true, isDouble: false, isRedouble: false };

      expect(_makeAuctionDisplayItem(NORTH, bid)).toBe(`<b>${handName[NORTH][0]}&nbsp;Pass</b>&nbsp;| `);
      expect(_makeAuctionDisplayItem(SOUTH, bid)).toBe(`<b>${handName[SOUTH][0]}&nbsp;Pass</b>&nbsp;| `);
    });

    it('omits <b> tags for EAST and WEST bids', () => {
      const bid = { level: 0, isPass: true, isDouble: false, isRedouble: false };

      expect(_makeAuctionDisplayItem(EAST, bid)).toBe(`${handName[EAST][0]}&nbsp;Pass&nbsp;| `);
      expect(_makeAuctionDisplayItem(WEST, bid)).toBe(`${handName[WEST][0]}&nbsp;Pass&nbsp;| `);
    });
  });

  describe('level 0 calls', () => {
    it('formats Pass bids', () => {
      const bid = { level: 0, isPass: true, isDouble: false, isRedouble: false };

      expect(_makeAuctionDisplayItem(EAST, bid)).toBe('E&nbsp;Pass&nbsp;| ');
    });

    it('formats Double bids', () => {
      const bid = { level: 0, isPass: false, isDouble: true, isRedouble: false };

      expect(_makeAuctionDisplayItem(WEST, bid)).toBe('W&nbsp;Dbl&nbsp;| ');
    });

    it('formats Redouble bids', () => {
      const bid = { level: 0, isPass: false, isDouble: false, isRedouble: true };

      expect(_makeAuctionDisplayItem(NORTH, bid)).toBe('<b>N&nbsp;RDbl</b>&nbsp;| ');
    });
  });

  describe('contract bids (level > 0)', () => {
    it('formats no-trump contracts without suit markup', () => {
      const bid = { level: 3, trump: TrumpSuit.noTrump };

      expect(_makeAuctionDisplayItem(SOUTH, bid)).toBe('<b>S&nbsp;3NT</b>&nbsp;| ');
    });

    it('formats red suits with html_suit_red span', () => {
      const heartBid = { level: 4, trump: TrumpSuit.heart };
      const diamondBid = { level: 2, trump: TrumpSuit.diamond };

      expect(_makeAuctionDisplayItem(SOUTH, heartBid)).toBe(
        '<b>S&nbsp;4<span class="html_suit_red">♥</span></b>&nbsp;| '
      );
      expect(_makeAuctionDisplayItem(EAST, diamondBid)).toBe(
        'E&nbsp;2<span class="html_suit_red">♦</span>&nbsp;| '
      );
    });

    it('formats black suits with html_suit_black span', () => {
      const spadeBid = { level: 1, trump: TrumpSuit.spade };
      const clubBid = { level: 5, trump: TrumpSuit.club };

      expect(_makeAuctionDisplayItem(NORTH, spadeBid)).toBe(
        '<b>N&nbsp;1<span class="html_suit_black">♠</span></b>&nbsp;| '
      );
      expect(_makeAuctionDisplayItem(WEST, clubBid)).toBe(
        'W&nbsp;5<span class="html_suit_black">♣</span>&nbsp;| '
      );
    });
  });
});