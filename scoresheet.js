// (C) 2015 Wesley Steiner

var bridge = { };

bridge.WE = 0;
bridge.THEY = 1;
bridge.CLUB = 0;
bridge.DIAMOND = 1;
bridge.HEART = 2;
bridge.SPADE = 3;
bridge.NOTRUMP = 4;
var NOT_DOUBLED = 1;
var DOUBLED = 2;
var REDOUBLED = 4;

function Opponent(who) {
	return (who == bridge.WE) ? bridge.THEY : bridge.WE;
}

bridge.TRUMP_TEXT = new Array("C", "D", "H", "S", "NT");
bridge.TRUMP_VALUE = new Array(20,20,30,30,40);

bridge.MadeContract = function(who, level, trump, doubling)
{
	this.who = who;
	this.level = level;
	this.trump = trump;
	this.doubling = doubling;
	this.made = 0;

	this.Text = function() { return this.level + bridge.TRUMP_TEXT[this.trump]; };

	this.Clone = function()
	{
		var clone = new bridge.MadeContract(this.who, this.level, this.trump, this.doubling);
		clone.made = this.made;
		return clone;
	};

	this.Value = function()
	{
		if (this.trump == bridge.NOTRUMP) { return this.doubling * (bridge.TRUMP_VALUE[this.trump] + 30 * (this.level - 1)); }
		return this.doubling * bridge.TRUMP_VALUE[this.trump] * this.level;
	};

	function ToString() {
		var s = "(" + bridge.TEAM_NAME[this.who] + ") ";
		if (this.level > 0) {
			s += this.level + bridge.TRUMP_TEXT[this.trump];
			if (this.doubling != NOT_DOUBLED) s += (this.doubling == DOUBLED) ? " dbld" : " re-dbld";
			if (this.made != 0) s += ", " + ((this.made > 0) ? "up " : "down ") + Math.abs(this.made);
		}
		return s;
	}

	this.ToString = ToString;
};

var NOT_VULNERABLE = 1;
var VULNERABLE = 2;
var TRUMP_VALUE_OVERTRICK = new Array(20,20,30,30,30);
bridge.TEAM_NAME = new Array("WE", "THEY");

function GrayText(s) {
	return '<a style="color:gray; font-weight:normal">' + s + '</a>';
}

function ScoreLineData(description, amount, ordinal) {
	function SubStr(n) { return '#' + ordinal; }

	function ToString(who) {
		if (who == bridge.WE) return  GrayText(SubStr(ordinal) + ' (' + description + ') ') + amount;
		else return amount + GrayText(' (' + description + ') ' + SubStr(ordinal));
	}

	this.description = description;
	this.amount = amount;
	this.ordinal = ordinal;
	this.ToString = ToString;
}

function OverTrickText(made, trump, doubling) {
	return '+' + made + bridge.TRUMP_TEXT[trump] + DoublingSuffix(doubling);
}

function UnderTrickText(made, doubling) {
	return made.toString() + DoublingSuffix(doubling);
}

function RubberText(n) { return n + 'rbr'; }

function UnderTrickPoints(down, doubling, vulnerability) {
	if (doubling == NOT_DOUBLED) return (50 * down * vulnerability);
	var t = 0;
	for (var i = 1; i <= down; i++) {
		if (vulnerability == VULNERABLE) { t += ((i == 1) ? 50 : 75) * doubling * 2; }
		else { t += ((i == 1) ? 50 : ((i < 4) ? 100 : 150)) * doubling; }
	}
	return t;
}

function OverTrickPoints(up, trump, doubling, vulnerability) {
	if (doubling == NOT_DOUBLED) return up * TRUMP_VALUE_OVERTRICK[trump];
	return up * (((doubling == DOUBLED) ? 100 : 200) * vulnerability);
}

function DoublingSuffix(doubling) {
	return (doubling == NOT_DOUBLED) ? '' : ((doubling == DOUBLED) ? '/d' : '/dd');
}

function BridgeScore() {
	this.ordinal = 0;

	this.ClearTally = function() {
		this.above_line_data = new Array(2);
		this.above_line_data[bridge.WE] = [];
		this.above_line_data[bridge.THEY] = [];
		this.below_line_games = new Array(3);
		for (var i = 0; i < this.below_line_games.length; i++)
			{
			this.below_line_games[i] = new Array(2);
			this.below_line_games[i][bridge.WE] = [];
			this.below_line_games[i][bridge.THEY] = [];
			}
		this.current_game = 0;
	};

	function Clear() {
		this.results = [];
		this.ordinal = 0;
		this.ClearTally();
	}

	this.SumLines = function(data) {
		var t = 0;
		for (var i in data) { t += data[i].amount; }
		return t;
	};

	this.AboveLineTotal = function(who) { return this.SumLines(this.above_line_data[who]); };

	this.GameTotal = function(who,index) {
		return this.SumLines(this.below_line_games[index][who]);
	};

	this.BelowLineTotal = function(who) {
		return this.GameTotal(who, 0) + this.GameTotal(who, 1) + this.GameTotal(who, 2);
	};

	this.Total = function(who) { return this.AboveLineTotal(who) + this.BelowLineTotal(who); };

	this.GamesWonBy = function(who) {
		var t = 0;
		for (var i = 0; i < this.below_line_games.length; i++) if (this.GameTotal(who, i) >= 100) ++t;
		return t;
	};

	this.Vulnerability = function(who) {
		return (this.GamesWonBy(who) == 0) ? NOT_VULNERABLE : VULNERABLE;
	};

	this.RubberDone = function() {
		return (this.GamesWonBy(bridge.WE) == 2) || (this.GamesWonBy(bridge.THEY) == 2);
	};

	this.WhoWon = function() {
		return this.RubberDone() ? bridge.TEAM_NAME[(this.GamesWonBy(bridge.WE) == 2) ? bridge.WE : bridge.THEY] : "";
	};

	this.VulnerabilitySuffix = function(text, who) {
		var r = text;
		if (this.Vulnerability(who) == VULNERABLE) r += '/v';
		return r;
	};

	this.TallyResults = function() {
		this.ClearTally();
		for (var i = 0; i < this.results.length; ++i) {
			var contract = this.results[i];
			var ordinal = i + 1;
			if (contract.made >= 0) {
				var above = this.above_line_data[contract.who];
				if (contract.level == 6) above.push(new ScoreLineData(this.VulnerabilitySuffix('sm-slam', contract.who), (this.Vulnerability(contract.who) == VULNERABLE) ? 750 : 500, ordinal));
				else if (contract.level == 7) above.push(new ScoreLineData(this.VulnerabilitySuffix('gr-slam', contract.who), (this.Vulnerability(contract.who) == VULNERABLE) ? 1500 : 1000, ordinal));
				if (contract.made > 0) above.push(new ScoreLineData(this.VulnerabilitySuffix(OverTrickText(contract.made, contract.trump, contract.doubling), contract.who), OverTrickPoints(contract.made, contract.trump, contract.doubling, this.Vulnerability(contract.who)), ordinal));
				var game = this.below_line_games[this.current_game][contract.who];
				game.push(new ScoreLineData(contract.Text() + DoublingSuffix(contract.doubling), contract.Value(), ordinal));
				if (this.GameTotal(contract.who, this.current_game) >= 100) {
					++this.current_game;
					if (this.RubberDone()) above.push(new ScoreLineData(RubberText(this.current_game), (this.current_game > 2) ? 500 : 700, ordinal));
				}
				if (contract.doubling != NOT_DOUBLED) above.push(new ScoreLineData(((contract.doubling == DOUBLED) ? 'd' : 'dd'), (contract.doubling == REDOUBLED) ? 100 : 50, ordinal));
			}
			else {
				var above = this.above_line_data[Opponent(contract.who)];
				above.push(new ScoreLineData(this.VulnerabilitySuffix(UnderTrickText(contract.made, contract.doubling), contract.who), UnderTrickPoints(Math.abs(contract.made), contract.doubling, this.Vulnerability(contract.who)), ordinal));
			}
		}
	};

	this.Push = function(contract, made) {
		contract.made = made;
		this.results.push(contract);
		++this.ordinal;
		this.TallyResults();
    };

	this.Pop = function()
	{
		this.results.pop();
		--this.ordinal;
		this.TallyResults();
	};

	this.Clear = Clear;
	this.Clear();
}

var the_score = new BridgeScore();

function ContractBuilder() {
	this.contract = new bridge.MadeContract(bridge.WE, 1, bridge.CLUB, NOT_DOUBLED);

	function OnSuit(trump) {
		if (this.IsValid() && (trump != this.contract.trump)) {
			this.contract.trump = trump;
		} else {
			if (this.contract.level == 7) this.contract.level = 0;
			++this.contract.level;
			this.contract.made = 0;
			this.contract.trump = trump;
		}
	}

	this.ToString = function() {
		return this.contract.ToString();
	};

	this.OnSuit = OnSuit;
	this.Tricks = function() { return (6 + this.contract.level + this.contract.made); };
	this.UpOne = function() { if (this.Tricks() < 13) ++(this.contract.made); };
	this.DownOne = function() { if (this.Tricks() > 0) --(this.contract.made); };
	this.IsValid = function() { return (this.contract.level > 0); };

	this.FromData = function(data) {
		the_score = new BridgeScore();
		var i = 0;
		while (i < data.length) {
			this.contract.who = (data[i] == 'W') ?bridge.WE :bridge.THEY;
			++i;
			this.contract.level = parseInt(data[i], 10);
			++i;
			this.contract.trump = (data[i] == 'C') ?bridge.CLUB :(data[i] == 'D') ?bridge.DIAMOND :(data[i] == 'H') ?bridge.HEART :(data[i] == 'S') ?bridge.SPADE :bridge.NOTRUMP;
			++i;
			this.contract.doubling = parseInt(data[i], 10);
			++i;
			this.contract.made = parseInt(data[i], 16) - (6 + this.contract.level);
			++i;
			the_score.Push(this.contract.Clone(), this.contract.made);
		}
	};
}

var the_builder = new ContractBuilder();

function AboveLineHTML(score,who) {
	var r = '';
	var above = score.above_line_data[who];
	for (var i = Math.max(2, above.length); i > 0; i--)
	{
		if (i <= above.length) r += above[i-1].ToString(who);
		if (i > 1) r += '<br>';
	}
	return r;
}

function BelowLineHTML(score, game, who) {
	var g = score.below_line_games[game][who];
	var r = (g.length>0) ? "" : ('<center>' + GrayText('Game ' + (game + 1)));
	for (var i=0; i<g.length; i++) r += g[i].ToString(who)+"<br>";
	return r;
}

function TotalHTML(score, who) {
	if (who == bridge.WE) return GrayText('(Total)') + ' ' + score.Total(who);
	else return score.Total(who) + ' ' + GrayText('(Total)');
}

function HandsHTML(score) {
	var s = "";
	for (var i = 0; i < score.results.length; i++)
	{
		s +=  "#" + (i + 1) + " ";
		s += score.results[i].ToString() + "<br>";
	}
	if (score.RubberDone()) s += "<a style='color:red; font-weight:bold'>GAME OVER</a><br>";
	// + score.WhoWon() + " won the Rubber</b><p>Refresh the page to start a new Rubber.</p>";
	return s;
}

var ABOVE_LINE_ROW_INDEX = 1;
var BELOW_LINE_ROW_INDEX = 3;
var TOTALS_ROW_INDEX = 6;

function UpdateTable(scorePadElement, score) {
	scorePadElement.rows[ABOVE_LINE_ROW_INDEX].cells[bridge.WE].innerHTML = AboveLineHTML(score, bridge.WE);
	scorePadElement.rows[ABOVE_LINE_ROW_INDEX].cells[bridge.THEY].innerHTML = AboveLineHTML(score, bridge.THEY);
	for (var game = 0; game < 3; game++) {
		scorePadElement.rows[BELOW_LINE_ROW_INDEX + game].cells[bridge.WE].innerHTML = BelowLineHTML(score, game, bridge.WE);
		scorePadElement.rows[BELOW_LINE_ROW_INDEX + game].cells[bridge.THEY].innerHTML = BelowLineHTML(score, game, bridge.THEY);
	}
	scorePadElement.rows[TOTALS_ROW_INDEX].cells[bridge.WE].innerHTML = TotalHTML(score, bridge.WE);
	scorePadElement.rows[TOTALS_ROW_INDEX].cells[bridge.THEY].innerHTML = TotalHTML(score, bridge.THEY);
}

function initializeScoreSheet(games, scorePadElement, handsPlayedElement) {
  var gameInProgress = (games != null && games.length > 0);
  if (gameInProgress) the_builder.FromData(games);
  handsPlayedElement.innerHTML = HandsHTML(the_score);
  UpdateTable(scorePadElement, the_score);
  return gameInProgress;
}
