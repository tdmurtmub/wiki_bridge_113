/**
 * Scorekeeper class to track bridge points and games.
 */
export class Scorekeeper {
  static _pointsForGame = 100;
  static _trumpValue = [20, 20, 30, 30, 30];

  constructor() {
    this._hands = "";
    this.clear();
  }

  static constructFromStream(hands) {
    const sk = new Scorekeeper();
    sk.fromStream(hands);
    return sk;
  }

  get isGameOver() {
    let gameIndex = 0;
    const gamePoints = {
      we: [0, 0, 0],
      they: [0, 0, 0]
    };

    const matches = this._hands.match(/.{5}/g) || [];
    matches.forEach((hand) => {
      const getHandValue = (level, trump, double, made) => {
        if ((made - 6) >= level) {
          const trumpIdx = [0, 1, 2, 3, 4].indexOf(trump);
          if (trump === 4) {
            return (double * 40 + (double * Scorekeeper._trumpValue[trumpIdx] * (level - 1)));
          } else {
            return (double * level * Scorekeeper._trumpValue[trumpIdx]);
          }
        } else {
          return 0;
        }
      };

      const getTrumpType = (t) => {
        return (t === 'C') ? 0 :
          (t === 'D') ? 1 :
            (t === 'H') ? 2 :
              (t === 'S') ? 3 : 4;
      };

      const team = (hand[0] === 'W') ? "we" : "they";
      gamePoints[team][gameIndex] += getHandValue(
        parseInt(hand[1]),
        getTrumpType(hand[2]),
        parseInt(hand[3]),
        parseInt(hand[4], 16)
      );

      if (gamePoints[team][gameIndex] >= Scorekeeper._pointsForGame) {
        gameIndex++;
      }
    });

    const isGameWonBy = (team) => {
      const games = gamePoints[team];
      const wonGames = games.filter(points => points >= Scorekeeper._pointsForGame);
      return wonGames.length >= 2;
    };

    return isGameWonBy("we") || isGameWonBy("they");
  }

  /*
   * Adds the results of a hand to the score keeper.
   */
  addHand(team, level, trump, doubling, made) {
    const teamChar = (team === "we") ? 'W' : 'T';
    const trumpChar = (trump === 0) ? 'C' :
      (trump === 1) ? 'D' :
        (trump === 2) ? 'H' :
          (trump === 3) ? 'S' : 'N';

    // doubling: notDoubled=0, doubled=1, redoubled=2
    const doubleFactor = (doubling === 0) ? '1' : (doubling === 1) ? '2' : '4';

    this._hands += teamChar +
      level.toString() +
      trumpChar +
      doubleFactor +
      made.toString(16).toUpperCase();
  }

  clear() {
    this._hands = "";
  }

  fromStream(hands) {
    this._hands = (hands === null) ? '' : hands;
    if (this.isGameOver) {
      this.clear();
    }
    return this;
  }

  toStream() {
    return this._hands;
  }
}