import {
  Badge, Delay, HtmlLabel,
  Linear, Pixel, Placement, PlayerProp,
  Seat,
  TabletopDiagnostics, TappableButton,
  centerInPixelRange, removeFromList, setTabletopOnTappedHandler
} from '../lib_30/cards/tabletop/tabletop.js';

import {
  CICM, CardProp,
  CardSpot,
  FannedPile, HandProp, SquaredPile, TabletopCardGame,
  fanned
} from '../lib_30/cards/cards.js';

import {
  Bid,
  CardInfo, DataRecord, EAST, NORTH, SOUTH, TaskType,
  TrumpSuit, WEST,
  aceValue, beforeAuction, bidSystem, canPlayAll, cardStates,
  copyListOfDataRecord, copyListOfListOfCardInfo,
  countTry, doubled,
  eqBid,
  exchangeCards, findCard, initSearch,
  initializeSimHandInfo, isSiliconBased, notDoubled,
  passBid, playCard, practicing, processBid, randomDealMode,
  rel, relData, relInfo, rotateHands, setupRubber, shouldRotateHands,
  sim, simData, simInfo, sortCards,
  theBids, theContract, theInfo, trickNo,
  trumpToStringAsCommand, turboState,
  winningBid, winningBidder
  // } from './turbo_bridge_0.0.0.js'; // local
} from 'https://cdn.jsdelivr.net/gh/tdmurtmub/turbo_bridge_js@0.0.0/turbo_bridge.min.js'; // remote

import { Scorekeeper } from './score_keeper.js?v=RC113';

/** Diagnostic settings for the package.
 * 
 * Change these values to enable or disable certain diagnostic features
 * during development.
 * 
 * Note: These settings may impact game behavior and should be used with caution.
 * 
 * Note: These settings are intended for internal testing and must be reset to
 * their default values in production environments.
 */

/** When true, the engine's bidding logic will handle the player's turn. */
export const _X_AUTO_BID = false;

/** When true, reveals the hidden cards of all players. */
export const _X_GOD_MODE = false;

// TabletopDiagnostics.autoPlay = true;

const _keyHands = 'QCKBRG_HANDS';

export const handName = ["North", "East", "South", "West"];
const _valueName = { 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "T", 11: "J", 12: "Q", 13: "K", 14: "A" };

const seats = [NORTH, EAST, SOUTH, WEST];

const _lowCardNumber = 0;
const _highCardNumber = 12;

const _displaySuitOrder = {
  1: TrumpSuit.spade,
  2: TrumpSuit.heart,
  3: TrumpSuit.club,
  4: TrumpSuit.diamond
};

/** Set to true while user is editing the contract after the auction has completed. */
let _editingContract = false;

let _theScoreKeeper = new Scorekeeper();
let _userBid;
let _theSpeakers = [];
let _bestChoice;
let _showHand = [false, false, false, false];
let _leadHand = 0;
let _doubleDummyMode = false;
let _cardChoice;

function getPartner(who) {
  if (who < SOUTH) {
    return who + 2;
  } else {
    return who - 2;
  }
}

function _getTeam(who) {
  return ((who === NORTH || who === SOUTH) ? "we" : "they");
}

/**
 * Returns the player to the "left" of [Who].
 */
function _nextTurn(who) {
  if (who === WEST) {
    return NORTH;
  } else {
    return who + 1;
  }
}

/**
 * Returns the team name that Player [who] belongs to.
 */
function _getShortTeamName(who) {
  let p1;
  let p2;
  if (who < SOUTH) {
    p1 = who;
    p2 = getPartner(who);
  } else {
    p1 = getPartner(who);
    p2 = who;
  }
  let S = handName[p1][0];
  S += "/";
  S += handName[p2][0];
  return S;
}

/**
 * Returns the abbreviated team name that "Player" belongs to.
 */
function _getTeamName(hand) {
  if (hand < SOUTH) {
    return `${handName[hand][0]}/${handName[getPartner(hand)][0]}`;
  } else {
    return `${handName[getPartner(hand)][0]}/${handName[hand][0]}`;
  }
}

/**
 * Converts a bid to its inner HTML representation for display.
 * @param {number} who - The player making the bid (NORTH, EAST, SOUTH, WEST).
 * @param {Bid} bid - The bid to convert.
 * @returns {string} The HTML representation of the bid.
 */
export function _makeBidDisplayItem(who, bid) {
  let result = `${handName[who][0]}&nbsp;`;
  if (bid.level === 0) {
    result +=  bid.isPass ? "Pass" : bid.isDouble ? "Dbl" : "RDbl";
  } else {
    result += `${bid.level.toString()}`;
    result += `${(bid.trump === TrumpSuit.noTrump) ? 'NT' : _colored(bid.trump)}`;
  }
  return result;
}

export function _makeAuctionDisplayItem(who, bid) {
  let result = "";
  if (who === NORTH || who === SOUTH) result += '<b>';
  result += _makeBidDisplayItem(who, bid)
  if (who === NORTH || who === SOUTH) result += '</b>';
  result += "&nbsp;| ";
  return result;
}

export function makeContractLabelPrefixHtml(who, contract, double) {
  let result = `${_getTeamName(who)} ${contract.level} `;
  result +=
    (contract.trump === TrumpSuit.noTrump) ? 'NT' : _colored(contract.trump);
  if (double > notDoubled) {
    result += ` ${double === doubled ? 'doubled' : 'redoubled'}`;
  }
  return result;
}

export function makeContractLabelHtml(who, contract, double, made) {
  let result = makeContractLabelPrefixHtml(who, contract, double);
  let up = made - 6 - contract.level;
  if (up !== 0) result += ` (${(up > 0) ? 'up' : 'down'} ${Math.abs(up)})`;
  return result;
}

export function makeContractSummaryHtml(wonRubber, wonGame) {
  var value = _getShortTeamName(turboState.theDummy);
  if ((rel.tricksWonByDeclarer >= (theContract.level + 6))) {
    value += ' made the contract';
    if (wonRubber) {
      value += ' and the Rubber';
    } else if (wonGame) {
      value += ' and Game';
    }
    var overTricks = rel.tricksWonByDeclarer - (theContract.level + 6);
    if (overTricks > 0) {
      value += ` with ${overTricks} overtrick`;
      if (overTricks > 1) value += "s";
    }
  } else {
    value += ` down ${theContract.level + 6 - rel.tricksWonByDeclarer}`;
  }
  value += '.';
  return value;
}

function _colored(trump) {
  var color = (trump === TrumpSuit.diamond || trump === TrumpSuit.heart)
    ? 'html_suit_red'
    : 'html_suit_black';
  return `<span class="${color}">${getTokenSuitGlyph(trump)}</span>`;
}

function convertCardType2TCard(info) {
  function convertCardType2TPip(val) {
    if (val === aceValue) {
      return TOKEN_RANK_ACE;
    } else {
      return val;
    }
  }

  return makeToken(convertCardType2TPip(info.value), info.suit);
}

/**
 * Encapsulates the four cards of a completed trick that are displayed
 * to the left and right of user's hand in such a way that the user can
 * peek into the last played tricks.
 */
class TrickPile extends FannedPile {
  /**
   * Creates a new [TrickPile] with ordinal number [n] (1-13)
   */
  constructor(tabletop, n) {
    super(tabletop, { capacity: 4, fan: fanned.none });
    // console.assert(n >= 1 && n <= 13); // n.isWithinRange(1, 13)
    this.ordinal = n;
    this.addBadge(new TrickCountBadge(tabletop, this)).show();
  }

  /**
   * Gets the game grid column number where this trick pile is located.
   */
  get gridColumn() {
    throw new Error("Abstract property gridColumn must be implemented");
  }

  getAnchor(metrics) {
    return new Pixel(
      metrics.left + this.game.getColumnOffset(this.gridColumn),
      metrics.height - metrics.edgeMargin - CICM.height
    );
  }

  accepts(token) {
    return false;
  }

  onPressed(dx, dy) {
    this.badges[0].onOffSwitch = false;
    this.tabletop.pointerReleaseTarget = this;
    this.savedAnchorX = this.anchor.x;
    this.flip();
    this.fan = fanned.right;
    this.fanMe();
    return true;
  }

  onReleased(dx, dy) {
    if (this.tabletop.pointerReleaseTarget === this) {

      // collapse the pile
      this.hide();
      this.fan = fanned.none;
      this.show();

      this.flip();
      this.snapTo(this.savedAnchorX, this.anchor.y);
      this.badges[0].onOffSwitch = true;
      this.badges[0].refresh();
      // NOTE: Hack Why isn't this automatic from previous statement?
    } else {
      super.onReleased(dx, dy);
    }
  }

  fanMe() {
    throw new Error("Abstract method fan must be implemented");
  }
}

class TrickCountBadge extends Badge {
  constructor(tabletop, prop) {
    super(tabletop, prop, { content: '', color: 'black' });
    // this.switchOn();
    this.show();
  }

  get content() {
    return this.parent.ordinal.toString();
  }
}

class DeclarerTrick extends TrickPile {
  constructor(tabletop, ordinal) {
    super(tabletop, ordinal);
  }

  fanMe() {
    this.fanRight();
  }

  get gridColumn() {
    return 1;
  }
}

class DefenderTrick extends TrickPile {
  constructor(tabletop, ordinal) {
    super(tabletop, ordinal);
  }

  fanMe() {
    this.snapTo(this.anchor.x - CICM.revealFanned * 3, this.anchor.y);
    this.fanRight();
  }

  get gridColumn() {
    return this.tabletop.game.columnsRequired;
  }
}

import { CardImageFactory } from 'https://cdn.jsdelivr.net/gh/tdmurtmub/card_image_factory_js@0.2.0/factory.min.js';

class BridgeHand extends HandProp {
  constructor(tabletop, seat) {
    super(tabletop, seat, { isUser: seat === Seat.south });
    this._who = seat;
    this.facing = Seat.south; // NOTE: until we have a dummy layout
    this.addBadge(new Badge(tabletop, this, { initiallyOn: seat === Seat.south }),
      (this._who % 2 === 0) ? Placement.middleLeft : Placement.bottomCenter);
  }

  get who() {
    return this._who;
  }

  get isCovered() {
    return false;
  }

  accepts(token) {
    return false;
  }

  get exposedSpacingX() {
    return Math.min(
      super.exposedSpacingX,
      Math.floor(Linear.spaceBetweenItems(this.cards.length, CICM.width,
        this.game.getColumnExtent(this.game.columnsRequired - 2)))
    );
  }

  get exposedSpacingY() {
    return Math.min(
      super.exposedSpacingY,
      Math.floor(Linear.spaceBetweenItems(this.cards.length, CICM.height,
        this.game.getRowExtent(this.game.rowsRequired - 2)))
    );
  }

  /**
   * Returns true if this hand is the dummy hand.
   */
  get isDummy() {
    return turboState.theDummy === null ? false : this.who === turboState.theDummy;
  }

  /**
   * Populates the hand from [info].
   */
  populate(info) {
    const getNthUnplayedCard = (n) => {
      let count = 0;
      for (let s = 1; s <= 4; ++s) {
        for (let i = _lowCardNumber; i <= _highCardNumber; ++i) {
          if ((!info[i].wasPlayed) && (info[i].suit === _displaySuitOrder[s])) {
            ++count;
          }
          if (count === n) {
            return convertCardType2TCard(info[i]);
          }
        }
      }
      return -1;
    };

    for (let i = 1; i <= 13; ++i) {
      let token = getNthUnplayedCard(i);
      this.addChild(new CardProp(this.tabletop, token,
        { faceup: (this._who === SOUTH) ? true : _X_GOD_MODE }));
    }
  }
}

let _thePlayerBoxes = {};

class BridgePlayer extends PlayerProp {
  constructor(tabletop, seat) {
    super(tabletop, seat, _theSpeakers[seat]);
    _thePlayerBoxes[seat] = this;
  }
}

let _thePlayers = {};

let theAuctionElement;
let theScoreSheetDiv;
let theContractLabel;

let _thePlayMarkers = [];
let _thePlayedCards = [null, null, null, null];

class AuctionButton extends TappableButton {
  static _next = 1;

  constructor(tabletop, action, { text = null } = {}) {
    super(tabletop, action, { text });
    this.ordinal = AuctionButton._next++;
    this.visible = false;
  }

  get _gutter() { return this.width / 7; }

  getAnchor(metrics) {
    let rowIdx = (this.index < 5) ? 0 : 1;
    let colIdx = (this.index < 5) ? this.index : this.index - 5;
    let itemsInRow = (rowIdx === 0) ? 5 : _theAuctionButtons.length - 5;
    let x = centerInPixelRange(Linear.spanOfItems(itemsInRow, this.width, this.width + this._gutter), 0, metrics.width) + (this.width + this._gutter) * colIdx;
    let y = _theHands[SOUTH].top - Linear.spanOfItems(2, this.height, this.height) - this._gutter + (this.height * rowIdx);
    return new Pixel(x, y);
  }
}

function _makeContractEditText(contract) {
  const from = makeContractLabelPrefixHtml(
    turboState.theDummy, theContract, turboState.theDoubledStatus);
  const to = makeContractLabelPrefixHtml(
    turboState.theDummy, contract, turboState.theDoubledStatus);
  return to === from ? `${from} (✓ or Edit)` : `${from} 🡆 ${to}`;
}

/**
 * A button that modifies and cycles the current bid (suit and level) during 
 * the auction phase of the game.
 */
class TrumpButton extends AuctionButton {
  static currentBid = new Bid();

  constructor(tabletop, trump, text) {
    super(tabletop, () => {
      if (TrumpButton.currentBid.trump === trump) {
        if (TrumpButton.currentBid.level === 7) {
          TrumpButton.currentBid.level = _editingContract ? 0 :
            (trump > theContract.trump) 
              ? theContract.level - 1 
              : theContract.level;
        }
        TrumpButton.currentBid.level++;
      } else {
        TrumpButton.currentBid.level = (trump > theContract.trump) 
          ? theContract.level 
          : theContract.level + 1;
        TrumpButton.currentBid.trump = trump;
      }
      _theBidButton.enable();
      if (_editingContract) {
        this.tabletop.announcer.announce(_makeContractEditText(TrumpButton.currentBid));
      } else {
        _thePlayerBoxes[SOUTH].speak(TrumpButton.currentBid.toString(), false);
      }
    }, { text: text });
    this._trump = trump;
    this.scale = 1.1;
    const colors = {
      0: CardImageFactory.cardBlack,
      1: CardImageFactory.cardRed,
      2: CardImageFactory.cardRed,
      3: CardImageFactory.cardBlack,
      4: CardImageFactory.cardYellow
    };
    this.textColor = colors[trump];
    // if (trump === TrumpSuit.noTrump) this.scale = 0.9;
  }

  /** @override */
  renderOverlay(ctx, cx, cy, radius) {
    super.renderOverlay(ctx, cx, cy, radius);
    if (this._trump !== TrumpSuit.noTrump) {
      // Render the suit pips explicity since the font glyphs are not consistent across platforms.
      paintSuit(ctx, this._trump, this.width / 2, cx, cy);
    }
  }
}

/**
 * A button that places the user's bid during the auction phase of the game.
 */
class BidButton extends AuctionButton {
  constructor(tabletop, bridge) {
    super(tabletop, () => {
      const getBidStr = (b) => b.isPass ? "Pass" : b.isDouble ? "Dbl" : b.isRedouble ? "RDbl" : b.level + trumpToStringAsCommand[b.trump][0];
      seats.filter(s => s !== SOUTH).forEach(p => _thePlayerBoxes[p].mute());
      _theAuctionButtons.forEach((b) => b.hide());
      _userBid = getBidStr(TrumpButton.currentBid);
      if (_editingContract) {
        _editingContract = false;
        tabletop.announcer.mute();
        const wasEdited = !eqBid(TrumpButton.currentBid, theContract);
        if (wasEdited) {
          theContract.copyFrom(TrumpButton.currentBid);
          theAuctionElement.innerHTML += `<br><b>*** MODIFIED ***<br>${_makeBidDisplayItem(SOUTH, theContract)}</b>`;
        }
        setTimeout(() => bridge.afterAuction(), Delay.play);
      } else {
        processBid(_userBid, SOUTH, turboState.theDummy);
        bridge.processBidBy(SOUTH);
      }
    });
    this.scale = 0.9;
  }

  get text() { return '✓'; }
}

/**
 * A button that places a pass bid during the auction phase of the game.
 */
class PassButton extends AuctionButton {
  constructor(tabletop, bridge) {
    super(tabletop, () => {
      _theAuctionButtons.forEach(b => b.hide());
      _userBid = "PASS";
      processBid(_userBid, SOUTH, turboState.theDummy);
      _thePlayerBoxes[SOUTH].speak(winningBid.toString(), false);
      bridge.processBidBy(SOUTH);
    });
    this.scale = 0.9;
  }

  get text() { return '✕'; }
}

/**
 * A button that doubles the current bid during the auction phase of the game.
 */
class DoubleButton extends AuctionButton {
  constructor(tabletop, bridge) {
    super(tabletop, () => {
      _theAuctionButtons.forEach(b => b.hide());
      _userBid = "DBL";
      processBid(_userBid, SOUTH, turboState.theDummy);
      _thePlayerBoxes[SOUTH].speak('double', false);
      bridge.processBidBy(SOUTH);
    });
  }

  get text() { return '!'; }
}

/**
 * A button that redoubles the current bid during the auction phase of the game.
 */
class RedoubleButton extends AuctionButton {
  constructor(tabletop, bridge) {
    super(tabletop, () => {
      _theAuctionButtons.forEach(b => b.hide());
      _userBid = "RDBL";
      processBid(_userBid, SOUTH, turboState.theDummy);
      _thePlayerBoxes[SOUTH].speak('redouble', false);
      bridge.processBidBy(SOUTH);
    });
    this.scale = Math.sqrt(2);
  }

  get text() { return '!!'; }
}

let _theDblButton;
let _theRedoubleButton;
let _theBidButton;
let _thePassButton;
let _theTrumpButtons = {};
let _theAuctionButtons = [];
let _theDeclarerTricks = {};
let _theDefenderTricks = {};
let _theHands = [null, null, null, null];

const playedCardOffset = () => CICM.width / 8;

function _getPlayedCardAnchorX(who, w) {
  let offset = playedCardOffset();
  switch (who) {
    case NORTH: return Math.trunc((w / 2) - (CICM.width / 2) + offset);
    case SOUTH: return Math.trunc((w / 2) - (CICM.width / 2) - offset);
    case WEST: return Math.trunc((w / 2) - CICM.width - offset);
    case EAST: return Math.trunc((w / 2) + offset);
    default: return 0;
  }
}

function _getPlayedCardAnchorY(who, h) {
  let offset = playedCardOffset();
  switch (who) {
    case EAST: return Math.trunc((h / 2) - (CICM.height / 2) - offset);
    case WEST: return Math.trunc((h / 2) - (CICM.height / 2) + offset);
    case NORTH: return Math.trunc((h / 2) - CICM.height - offset);
    case SOUTH: return Math.trunc((h / 2) + offset);
    default: return 0;
  }
}

// NOTE: Fix Special handling for repositioning the trick cards until the Slide function is implemented properly.
// The Slide function actually destroys the pile and creates a new one so overriding the anchor point cannot be done.
export function onBridgeTabletopResize(newWidth, newHeight) {
  let pile;
  let handIterator = _leadHand; //Rel.LeadHand;
  for (let i = 0; i < 4; ++i) {
    pile = _thePlayedCards[(_leadHand + i) & 3];
    if (pile != null) {
      pile.hide();
      pile.anchor = new Pixel
        (_getPlayedCardAnchorX(handIterator, newWidth),
          _getPlayedCardAnchorY(handIterator, newHeight));
      pile.show();
      handIterator = _nextTurn(handIterator);
    }
  }
}

function _checkSyncHand(info, who) {
  let played = 0;
  for (let f in info) {
    if (info[f].wasPlayed) ++played;
  }
  if (_theHands[who].count !== (13 - played)) {
    throw new Error(`Sync error for ${handName[who]}: hand count ${_theHands[who].count} vs played ${played}`);
  }
  return true;
}

function _checkSync() {
  return seats.every(who => _checkSyncHand(relInfo[who], who));
}

function _checkSyncPlayer(info, who) {
  return _checkSyncHand(info, who);
}

function _simulateCardChoice(index) {
  sim.copyFrom(rel);
  copyListOfListOfCardInfo(simInfo, relInfo);
  copyListOfDataRecord(simData, relData);
  let pc = simInfo[sim.playingHand][index];
  if (theInfo[sim.playingHand].minL[pc.suit] > 0) theInfo[sim.playingHand].minL[pc.suit]--;
  if ((sim.playedCardCount & 3 !== 0) && (pc.suit !== sim.leadSuit)) theInfo[sim.playingHand].minL[sim.leadSuit] = -1;
  return sim.playingHand;
}

function _keepCardChoice(index) {
  playCard(sim.playingHand, index);
  rel.copyFrom(sim);
  copyListOfListOfCardInfo(relInfo, simInfo);
  copyListOfDataRecord(relData, simData);
}

class PlayMarker extends SquaredPile {
  constructor(tabletop, who) {
    super(tabletop);
    this._who = who;
    this.disable();
    this.showFootprint = true;
  }

  get emptyHintText() { return ["N", "E", "S", "W"][this._who]; }

  getAnchor(metrics) {
    return new Pixel(
      _getPlayedCardAnchorX(this._who, metrics.width),
      _getPlayedCardAnchorY(this._who, metrics.height));
  }

  accepts(token) {
    _cardChoice = -1;
    _userBid = getTokenRankChar(
      getTokenRank(token)) + trumpToStringAsCommand[getTokenSuit(token)][0];
    for (let tryNo = 0; tryNo <= 12; ++tryNo) {
      if (cardStates[tryNo].shouldTry) {
        let info = relInfo[rel.playingHand][tryNo];
        if (_userBid === _valueName[info.value] + trumpToStringAsCommand[info.suit][0] ||
          ((_userBid === _valueName[info.value]) ||
            (_userBid == "") && !canPlayAll)) {
          _cardChoice = tryNo;
        }
      }
    }
    return this.isEmpty && (_cardChoice !== -1);
  }

  onDropped(prop) {
    super.onDropped(prop);
    _bestChoice = _cardChoice;
    let hand = _simulateCardChoice(_bestChoice);
    _keepCardChoice(_bestChoice);
    this.game.finishPlayedCard(hand, prop);
    _theHands[SOUTH].disable();
    _theHands[NORTH].disable();
    setTimeout(() => this.game.afterCardPlayed(), Delay.play);
  }
}

function _dealNewCards() {
  for (let i = 0; i <= 50; ++i) {
    let j;
    do { j = i + Math.floor(Math.random() * (52 - i)); } while (simInfo[j & 3][j >> 2].isKnown);
    exchangeCards(i, j);
  }
}

function _threePasses() {
  if (turboState.theBidNo < 4) return false;
  for (let i = turboState.theBidNo - 3; i <= turboState.theBidNo - 1; ++i) if (!theBids.get(i).isPass) return false;
  return true;
}

function _convertChoiceToCardNo(token, hand) {
  for (let n = 1; n <= hand.count; ++n) {
    if (Math.abs(hand.getCardAt(n).token) === token) return n;
  }
  return -1;
}

function _cleanupHands(tabletop) {
  seats.forEach(h => {
    _theHands[h].cards.forEach(c => {
      c.hide();
      removeFromList(tabletop.handLayer, c);
    });
    _theHands[h].children = [];
    _theHands[h].hide();
  });
}

export class TabletopBridge extends TabletopCardGame {
  constructor(storage, tabletop, factory, elements = {}) {
    super(storage, tabletop, factory);
    this._lastInfo = [
      Array.from({ length: 13 }, () => new CardInfo()),
      Array.from({ length: 13 }, () => new CardInfo()),
      Array.from({ length: 13 }, () => new CardInfo()),
      Array.from({ length: 13 }, () => new CardInfo()),
    ];
    this._lastData = [new DataRecord(), new DataRecord(), new DataRecord(), new DataRecord()];
    theAuctionElement = this.host.hostDocument.getElementById('html_auction_element');
    theScoreSheetDiv = this.host.hostDocument.getElementById('brg_scoring');
    _theSpeakers.push(elements.speakerNorth),
    _theSpeakers.push(elements.speakerEast),
    _theSpeakers.push(elements.speakerSouth),
    _theSpeakers.push(elements.speakerWest)
  }

  get rowsRequired() { return 5; }

  get columnsRequired() { return this.tabletop.aspectRatio > 1.30 ? 7 : 6; }

  setup() {
    super.setup();
    theContractLabel = new HtmlLabel(this.tabletop, this.host.hostDocument.getElementById('html_brg_contract'));

    _theHands[EAST] = new BridgeHand(this.tabletop, Seat.east);
    this.tabletop.addProp(_theHands[EAST], { layer: this.tabletop.handLayer });

    _theHands[WEST] = new BridgeHand(this.tabletop, Seat.west);
    this.tabletop.addProp(_theHands[WEST], { layer: this.tabletop.handLayer });

    _theHands[NORTH] = new BridgeHand(this.tabletop, Seat.north);
    this.tabletop.addProp(_theHands[NORTH], { layer: this.tabletop.handLayer });

    _theHands[SOUTH] = new BridgeHand(this.tabletop, Seat.south);
    this.tabletop.addProp(_theHands[SOUTH], { layer: this.tabletop.handLayer });

    if (_X_GOD_MODE) {
      for (let hand of _theHands) {
        hand.badges[0].onOffSwitch = true;
      }
    }
    this._thePointsBadge = _theHands[SOUTH].badges[0];
    this._thePointsBadge.onOffSwitch = true;

    _thePlayers[Seat.north] = new BridgePlayer(this.tabletop, Seat.north);
    _thePlayers[Seat.east] = new BridgePlayer(this.tabletop, Seat.east);
    _thePlayers[Seat.south] = new BridgePlayer(this.tabletop, Seat.south);
    _thePlayers[Seat.west] = new BridgePlayer(this.tabletop, Seat.west);

    for (let i = 1; i <= 13; ++i) {
      _theDeclarerTricks[i] = this.tabletop.addProp(new DeclarerTrick(this.tabletop, i));
      _theDefenderTricks[i] = this.tabletop.addProp(new DefenderTrick(this.tabletop, i));
    }

    _theTrumpButtons[TrumpSuit.club] = new TrumpButton(this.tabletop, TrumpSuit.club);
    _theTrumpButtons[TrumpSuit.diamond] = new TrumpButton(this.tabletop, TrumpSuit.diamond);
    _theTrumpButtons[TrumpSuit.heart] = new TrumpButton(this.tabletop, TrumpSuit.heart);
    _theTrumpButtons[TrumpSuit.spade] = new TrumpButton(this.tabletop, TrumpSuit.spade);
    _theTrumpButtons[TrumpSuit.noTrump] = new TrumpButton(this.tabletop, TrumpSuit.noTrump, '★');

    _thePassButton = new PassButton(this.tabletop, this);
    _theDblButton = new DoubleButton(this.tabletop, this);
    _theRedoubleButton = new RedoubleButton(this.tabletop, this);
    _theBidButton = new BidButton(this.tabletop, this);

    _theAuctionButtons = [
      _theTrumpButtons[TrumpSuit.club],
      _theTrumpButtons[TrumpSuit.diamond],
      _theTrumpButtons[TrumpSuit.heart],
      _theTrumpButtons[TrumpSuit.spade],
      _theTrumpButtons[TrumpSuit.noTrump],
      _thePassButton,
      _theDblButton,
      _theRedoubleButton,
      _theBidButton,
    ];

    for (let button of _theAuctionButtons) {
      this.tabletop.addProp(button, { layer: this.tabletop.topLayer, show: false });
    }
    setupRubber();
    const saved = this.storage[_keyHands] || "";
    _theScoreKeeper.fromStream(saved);
    if (saved !== "" && _theScoreKeeper.toStream() === "") {   // it was a finished rubber
      this.storage.removeItem(_keyHands);
      this.host.updateScoreSheet("");
    }
  }

  async start() {
    this.snapDeal();
  }

  get playForDeclarer() { return true; }

  clearTricks() {
    for (let i = 13; i >= 1; --i) {
      _theDeclarerTricks[i].badges[0].onOffSwitch = false;
      _theDeclarerTricks[i].snapDiscard();
      _theDefenderTricks[i].badges[0].onOffSwitch = false;
      _theDefenderTricks[i].snapDiscard();
    }
  }

  preAuction() {
    isSiliconBased[SOUTH] = _X_AUTO_BID;
    isSiliconBased[NORTH] = true;
    beforeAuction();
    TabletopBridge._defenderTricksN = 0;
    TabletopBridge._declarerTricksN = 0;
    theAuctionElement.innerHTML = '';
  }

  snapDeal() {
    _theHands[NORTH].isUser = _X_GOD_MODE;
    _theHands[WEST].isUser = _X_GOD_MODE;
    _theHands[EAST].isUser = _X_GOD_MODE;

    copyListOfListOfCardInfo(simInfo, relInfo);
    copyListOfDataRecord(simData, relData);
    initializeSimHandInfo();
    if (randomDealMode()) {
      let limit = Math.floor(Math.random() * 3) + 1;
      for (let i = 1; i <= limit; ++i) {
        _dealNewCards();
      }
      copyListOfListOfCardInfo(relInfo, simInfo);
      copyListOfDataRecord(relData, simData);
      if (practicing() && shouldRotateHands()) rotateHands();
    }
    sortCards();
    copyListOfListOfCardInfo(relInfo, simInfo);
    copyListOfDataRecord(relData, simData);

    for (let seat of seats) {
      _theHands[seat].populate(relInfo[seat]);
    }

    // console.assert(_checkSync());
    copyListOfListOfCardInfo(this._lastInfo, relInfo);
    copyListOfDataRecord(this._lastData, relData);

    for (let hand of _theHands) {
      hand.badges[0].content = relData[hand.who].p.toString();
    }

    this.preAuction();
    for (let n = 1; n <= 13; ++n) {
      _theDeclarerTricks[n].disable();
      _theDeclarerTricks[n].hide();
      _theDefenderTricks[n].disable();
      _theDefenderTricks[n].hide();
    }
    this._thePointsBadge.onOffSwitch = true;
    this._thePointsBadge.refresh();
    setTimeout(() => this.beforeBidBy((turboState.dealer + turboState.theBidNo) & 3), Delay.play);
  }

  beforeBidBy(who) {
    _thePlayerBoxes[who].mute();
    winningBid.copyFrom(passBid);
    turboState.theBestVal = 1;
    if (isSiliconBased[who]) {
      setTimeout(() => this.bidFor(who), Delay.play);
    } else {
      TrumpButton.currentBid.copyFrom(theContract);
      for (let button of _theAuctionButtons) {
        button.enable();
      }
      if ((!theContract.isPass) && (winningBidder === EAST || winningBidder === WEST)) {
        _theDblButton.enable();
      } else {
        _theDblButton.disable();
      }
      if (turboState.theDoubledStatus === 1) {
        _theRedoubleButton.enable();
      } else {
        _theRedoubleButton.disable();
      }
      _theBidButton.disable();
      if (theContract.level === 7) {
        if (theContract.trump >= TrumpSuit.club) _theTrumpButtons[TrumpSuit.club].disable();
        if (theContract.trump >= TrumpSuit.diamond) _theTrumpButtons[TrumpSuit.diamond].disable();
        if (theContract.trump >= TrumpSuit.heart) _theTrumpButtons[TrumpSuit.heart].disable();
        if (theContract.trump >= TrumpSuit.spade) _theTrumpButtons[TrumpSuit.spade].disable();
        if (theContract.trump >= TrumpSuit.noTrump) _theTrumpButtons[TrumpSuit.noTrump].disable();
      }
      for (let button of _theAuctionButtons) {
        button.show();
      }
      _userBid = '';
    }
  }

  bidFor(who) {
    winningBid.copyFrom(passBid);
    turboState.theBestVal = bidSystem(who, passBid, TaskType.evaluate);
    processBid(_userBid, who, turboState.theDummy);
    _thePlayerBoxes[who].speak(winningBid.toString(), false);
    setTimeout(() => this.processBidBy(who), Delay.play);
  }

  processBidBy(who) {
    theAuctionElement.innerHTML += _makeAuctionDisplayItem(who, theBids.get(turboState.theBidNo - 1));
    if (_threePasses()) {
      Object.values(_thePlayerBoxes).forEach(box => box.mute());
      if (theContract.level > 0) {
        if (winningBidder === NORTH || winningBidder === SOUTH) {
          setTimeout(() => this.editContract(), Delay.play);
          return;
        } 
        setTimeout(() => this.afterAuction(), Delay.play);
      } else {
        setTimeout(() => this.abortHand(), Delay.play);
      }
    } else {
      setTimeout(() => this.beforeBidBy((turboState.dealer + turboState.theBidNo) & 3), Delay.play);
    }
  }

  abortHand() {
    _cleanupHands(this.tabletop);
    this.nextDealer();
    setTimeout(() => this.snapDeal(), Delay.play);
  }

  editContract() {
    _editingContract = true;
    this.tabletop.announcer.announce(_makeContractEditText(theContract));
    TrumpButton.currentBid.copyFrom(theContract);
    for (let button of _theAuctionButtons) {
      button.enable();
    }
    _thePassButton.disable();
    _theDblButton.disable();
    _theRedoubleButton.disable();
    _theAuctionButtons.forEach(button => button.show());
    return;
  }

  afterAuction() {
    for (let hand of _theHands) {
      hand.badges[0].onOffSwitch = false;
    }
    this._thePointsBadge.onOffSwitch = false;
    isSiliconBased[SOUTH] = TabletopDiagnostics.autoPlay;
    isSiliconBased[NORTH] = true;
    if ((turboState.theDummy === NORTH) && (!isSiliconBased[SOUTH])) {
      isSiliconBased[turboState.theDummy] = TabletopDiagnostics.autoPlay;
    } else if (turboState.theDummy === SOUTH) {
      if (this.playForDeclarer) {
        isSiliconBased[turboState.theDummy] = TabletopDiagnostics.autoPlay;
        isSiliconBased[getPartner(turboState.theDummy)] = TabletopDiagnostics.autoPlay;
      } else {
        isSiliconBased[turboState.theDummy] = true;
      }
    }
    rel.leadHand = (turboState.theDummy + 3) & 3;
    _leadHand = rel.leadHand;
    rel.playingHand = rel.leadHand;
    copyListOfListOfCardInfo(simInfo, relInfo);
    copyListOfDataRecord(simData, relData);
    _showHand[getPartner(turboState.theDummy)] = _doubleDummyMode;
    TabletopBridge._updateContractLabel();
    theContractLabel.show();
    setTimeout(() => this.doNextPlay(), Delay.play);
  }

  async playCardChoice(i) {
    let hand = _simulateCardChoice(i);
    let playedCard = simInfo[hand][i];
    let token = convertCardType2TCard(playedCard);
    let n = _convertChoiceToCardNo(token, _theHands[hand]);
    let prop = this.tabletop.pickUp(_theHands[hand].cards[n - 1]);

    _keepCardChoice(i);

    await prop.slideToPoint(new Pixel(
      _getPlayedCardAnchorX(hand, this.tabletop.width),
      _getPlayedCardAnchorY(hand, this.tabletop.height)));

    this.finishPlayedCard(hand, prop);
    return true;
  }

  finishPlayedCard(hand, card) {
    card.disable();
    _thePlayedCards[hand] = new CardSpot(this.tabletop);
    this.tabletop.addPropAtPoint(_thePlayedCards[hand], card.anchor);
    _thePlayedCards[hand].adopt(card);
    if (card.isFacedown) card.flip();
    if (sim.playedCardCount === 1) {
      if ((turboState.theDummy === SOUTH) && (!isSiliconBased[NORTH] || TabletopDiagnostics.autoPlay)) {
        this.showPlayerHand(NORTH);
      } else {
        this.showPlayerHand(turboState.theDummy);
      }
    }
  }

  showPlayerHand(who) {
    _theHands[who].isUser = true;
    for (let e of _theHands[who].cards) {
      e.faceup = true;
      e.enable();
      e.isDraggable = true;
    }
    _theHands[who].onTabletopResized(this.tabletop.width, this.tabletop.height);
  }

  nextDealer() {
    turboState.dealer = _nextTurn(turboState.dealer);
  }

  afterCardPlayed() {
    _thePlayMarkers[_thePlayMarkers.length - 1].showFootprint = false;
    if ((sim.playedCardCount & 3) === 0) {
      _thePlayedCards[rel.bestHand].addBadge(
        new Badge(this.tabletop, _thePlayedCards[rel.bestHand], {
          content: handName[rel.bestHand][0],
          initiallyOn: true,
          color: 'green'
        }),
        (rel.bestHand === NORTH) ? Placement.topCenter :
          (rel.bestHand === SOUTH) ? Placement.bottomCenter :
            (rel.bestHand === EAST) ? Placement.middleRight : Placement.middleLeft);

      TabletopBridge._updateContractLabel();
      setTabletopOnTappedHandler(async (x, y) => {
        _thePlayedCards[rel.bestHand].removeBadges();
        let trick = await this.collectPlayedCards();
        await this.moveTrick(trick);
        _thePlayMarkers = [];
        if (trickNo < 13) {
          setTimeout(() => this.doNextPlay(), Delay.play);
        } else {
          setTimeout(async () => await this.afterRound(), Delay.pause);
        }
      });
    } else {
      setTimeout(() => this.doNextPlay(), Delay.play);
    }
  }

  /** 
   * Collect the played cards into a single pile in preparation for transfer to the trick collection area.
   * 
   * Returns the trick pile that will receive the collected cards.
  */
  async collectPlayedCards() {
    setTabletopOnTappedHandler(null);

    let result;
    if ((rel.bestHand === turboState.theDummy) || (rel.bestHand === getPartner(turboState.theDummy))) {
      if (TabletopBridge._declarerTricksN > 0) _theDeclarerTricks[TabletopBridge._declarerTricksN].disable();
      TabletopBridge._declarerTricksN++;
      result = _theDeclarerTricks[TabletopBridge._declarerTricksN];
    } else {
      if (TabletopBridge._defenderTricksN > 0) _theDefenderTricks[TabletopBridge._defenderTricksN].disable();
      TabletopBridge._defenderTricksN++;
      result = _theDefenderTricks[TabletopBridge._defenderTricksN];
    }
    result.show();

    // Animate the collection process.
    for (let i = 0; i < 3; i++) {
      let pile = this.tabletop.surfaceLayer[this.tabletop.surfaceLayer.length - 1];

      // NOTE: Hack to prevent cards from being left behind on the surface layer
      _thePlayMarkers.forEach(prop => prop.children = []);
      // Correct fix is to find out why onDropped leaves a copy of the played 
      // card in the PlayMarker.children list and autoPlay does not.

      let targetSlot = this.tabletop.surfaceLayer[this.tabletop.surfaceLayer.length - 3];
      await pile.slideToPoint(targetSlot.anchor);
      pile.children.forEach((e) => targetSlot.addCard(e.token, { faceup: true }));
      
      // Remove the play target pair of props.
      this.tabletop.surfaceLayer.pop();
      this.tabletop.surfaceLayer.pop();
    }

    return result;
  }

  afterRound() {
    _theScoreKeeper.addHand(_getTeam(turboState.theDummy), theContract.level,
      theContract.trump, turboState.theDoubledStatus, rel.tricksWonByDeclarer);
    this.host.updateScoreSheet(_theScoreKeeper.toStream());
    this.storage[_keyHands] = _theScoreKeeper.toStream();
    theContractLabel.hide();
    this.clearTricks();
    onPopupDialog('wiki_popup_scoring');
    if (turboState.theDummy !== SOUTH) this.resetDummyHand(turboState.theDummy);
    this.nextDealer();
    if (_theScoreKeeper.isGameOver) {
      this.tabletop.announcer.announce("To continue, tap (☀) from the toolbar or refresh your Browser");
      localStorage.removeItem(_keyHands);
    } else {
      setTimeout(() => this.snapDeal(), Delay.play);
    }
  }

  resetDummyHand(who) {
    _theHands[who].isUser = false;
    for (let e of _theHands[who].cards) {
      e.faceup = false;
      e.disable();
      e.isDraggable = false;
    }
    _theHands[who].onTabletopResized(this.tabletop.width, this.tabletop.height);
  }

  async doNextPlay() {
    // console.assert(_checkSync());
    let hint = false;
    initSearch();
    // console.assert(checkSimSync());
    _thePlayMarkers.push(this.tabletop.addProp(new PlayMarker(this.tabletop, rel.playingHand)));
    if (isSiliconBased[rel.playingHand]) {
      _thePlayMarkers[_thePlayMarkers.length - 1].showFootprint = false;
      _thePlayMarkers[_thePlayMarkers.length - 1].refresh();
      _bestChoice = findCard(hint);
      await this.playCardChoice(_bestChoice)
      setTimeout(() => this.afterCardPlayed(), Delay.play);
    } else {
      if (countTry() === 1) {
        /* only one card that player can play so play it automatically */
        for (let tryNo = 0; tryNo <= 12; ++tryNo) {
          if (cardStates[tryNo].shouldTry) {
            _bestChoice = tryNo;
            await this.playCardChoice(_bestChoice)
            setTimeout(() => this.afterCardPlayed(), Delay.play);
          }
        }
      } else {
        hint = false;
        _cardChoice = -1;
        _theHands[rel.playingHand].enable();
        _userBid = '';
      }
    }
  }

  /** 
   * Transfer the played cards to the trick collection area.
   */
  async moveTrick(trick) {
    let pile = this.tabletop.surfaceLayer[this.tabletop.surfaceLayer.length - 1];
    pile.flip();
    await pile.slideToPoint(trick.anchor);
    pile.snapToPile(trick);

    // Remove the remaining play target pair of props.
    this.tabletop.surfaceLayer.pop();
    this.tabletop.surfaceLayer.pop();

    trick.badges[0].onOffSwitch = true;
    trick.badges[0].refresh(); // NOTE: Hack Why isn't this automatic from previous statement?
    trick.enable();
    _leadHand = rel.leadHand;
    return true;
  }

  static _updateContractLabel() {
    theContractLabel.text = makeContractLabelHtml(
      turboState.theDummy, theContract, turboState.theDoubledStatus, rel.tricksWonByDeclarer);
  }
}

TabletopBridge._declarerTricksN = 0;
TabletopBridge._defenderTricksN = 0;
