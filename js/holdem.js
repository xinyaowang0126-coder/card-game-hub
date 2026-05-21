(function () {
  "use strict";

  const STARTING_CHIPS = 1000;
  const SMALL_BLIND = 10;
  const BIG_BLIND = 20;

  const HAND_NAMES = [
    "High Card",
    "One Pair",
    "Two Pair",
    "Three of a Kind",
    "Straight",
    "Flush",
    "Full House",
    "Four of a Kind",
    "Straight Flush",
    "Royal Flush"
  ];

  const players = [
    {
      id: "player",
      name: "玩家",
      human: true,
      chips: STARTING_CHIPS,
      style: null
    },
    {
      id: "ai1",
      name: "AI 1",
      human: false,
      chips: STARTING_CHIPS,
      style: { tightness: 0.68, aggression: 0.38, bluffRate: 0.05, callTolerance: 0.52 }
    },
    {
      id: "ai2",
      name: "AI 2",
      human: false,
      chips: STARTING_CHIPS,
      style: { tightness: 0.42, aggression: 0.72, bluffRate: 0.12, callTolerance: 0.68 }
    }
  ];

  const state = {
    initialized: false,
    deck: [],
    community: [],
    pot: 0,
    currentBet: 0,
    minRaise: BIG_BLIND,
    dealerIndex: -1,
    activeIndex: -1,
    stage: "Pre-flop",
    handInProgress: false,
    showdown: false,
    message: "点击 New Hand 开始。",
    log: []
  };

  const els = {};

  function init() {
    if (state.initialized) {
      return;
    }

    Object.assign(els, {
      stage: document.getElementById("h-stage"),
      active: document.getElementById("h-active"),
      pot: document.getElementById("h-pot"),
      potCenter: document.getElementById("h-pot-center"),
      currentBet: document.getElementById("h-current-bet"),
      minRaise: document.getElementById("h-min-raise"),
      community: document.getElementById("h-community-cards"),
      status: document.getElementById("h-status"),
      log: document.getElementById("h-log"),
      playerCards: document.getElementById("h-player-cards"),
      playerChips: document.getElementById("h-player-chips"),
      playerBet: document.getElementById("h-player-bet"),
      playerBest: document.getElementById("h-player-best"),
      playerStatus: document.getElementById("h-player-status"),
      ai1Seat: document.getElementById("h-ai1"),
      ai1Cards: document.getElementById("h-ai1-cards"),
      ai1Chips: document.getElementById("h-ai1-chips"),
      ai1Bet: document.getElementById("h-ai1-bet"),
      ai1Status: document.getElementById("h-ai1-status"),
      ai2Seat: document.getElementById("h-ai2"),
      ai2Cards: document.getElementById("h-ai2-cards"),
      ai2Chips: document.getElementById("h-ai2-chips"),
      ai2Bet: document.getElementById("h-ai2-bet"),
      ai2Status: document.getElementById("h-ai2-status"),
      fold: document.getElementById("h-fold"),
      check: document.getElementById("h-check"),
      call: document.getElementById("h-call"),
      raise: document.getElementById("h-raise"),
      allin: document.getElementById("h-allin"),
      newHand: document.getElementById("h-new-hand"),
      reset: document.getElementById("h-reset-chips"),
      raiseInput: document.getElementById("h-raise-input")
    });

    els.fold.addEventListener("click", humanFold);
    els.check.addEventListener("click", humanCheck);
    els.call.addEventListener("click", humanCall);
    els.raise.addEventListener("click", humanRaise);
    els.allin.addEventListener("click", humanAllIn);
    els.newHand.addEventListener("click", newHand);
    els.reset.addEventListener("click", resetChips);

    state.initialized = true;
    resetPlayersForDisplay();
    updateUI();
  }

  function start() {
    init();
    if (!state.handInProgress && players[0].hole.length === 0) {
      newHand();
    } else {
      updateUI();
    }
  }

  function resetPlayersForDisplay() {
    players.forEach((player) => {
      player.hole = [];
      player.currentBet = 0;
      player.folded = false;
      player.allIn = false;
      player.acted = false;
      player.status = player.chips > 0 ? "Waiting" : "Bust";
      player.bestHand = null;
    });
  }

  function resetChips() {
    players.forEach((player) => {
      player.chips = STARTING_CHIPS;
    });
    state.message = "所有筹码已重置。";
    resetPlayersForDisplay();
    updateUI();
  }

  function newHand() {
    state.log = [];

    if (players.filter((player) => player.chips > 0).length < 2) {
      players.forEach((player) => {
        player.chips = STARTING_CHIPS;
      });
      addLog("筹码不足，已重置全部筹码。");
    }

    state.deck = CardSystem.shuffleDeck(CardSystem.createDeck());
    state.community = [];
    state.pot = 0;
    state.currentBet = 0;
    state.minRaise = BIG_BLIND;
    state.stage = "Pre-flop";
    state.handInProgress = true;
    state.showdown = false;
    state.message = "新一手牌开始";

    resetPlayersForDisplay();
    state.dealerIndex = nextPlayerWithChips(state.dealerIndex);

    for (let round = 0; round < 2; round += 1) {
      players.forEach((player) => {
        if (player.chips > 0) {
          player.hole.push(CardSystem.drawCard(state.deck));
        }
      });
    }

    const smallBlindIndex = nextPlayerWithChips(state.dealerIndex);
    const bigBlindIndex = nextPlayerWithChips(smallBlindIndex);
    postBlind(players[smallBlindIndex], SMALL_BLIND, "Small Blind");
    postBlind(players[bigBlindIndex], BIG_BLIND, "Big Blind");
    state.currentBet = Math.max(...players.map((player) => player.currentBet));
    state.activeIndex = nextActionableIndex(bigBlindIndex);

    addLog(`新一手牌开始，${players[state.dealerIndex].name} 为庄家。`);
    addLog(`${players[smallBlindIndex].name} posts small blind ${SMALL_BLIND}`);
    addLog(`${players[bigBlindIndex].name} posts big blind ${BIG_BLIND}`);

    updateUI();
    processAiTurns();
  }

  function postBlind(player, amount, label) {
    const paid = commitChips(player, amount);
    player.status = player.allIn || paid < amount ? "All-in" : label;
  }

  function commitChips(player, amount) {
    const paid = Math.min(Math.max(0, amount), player.chips);
    player.chips -= paid;
    player.currentBet += paid;
    state.pot += paid;
    if (player.chips === 0 && paid > 0) {
      player.allIn = true;
      player.status = "All-in";
    }
    return paid;
  }

  function humanFold() {
    if (!isHumanTurn()) {
      return;
    }
    foldPlayer(players[0]);
    advanceAfterAction();
  }

  function humanCheck() {
    if (!isHumanTurn() || getCallAmount(players[0]) !== 0) {
      return;
    }
    checkPlayer(players[0]);
    advanceAfterAction();
  }

  function humanCall() {
    if (!isHumanTurn() || getCallAmount(players[0]) === 0) {
      return;
    }
    callPlayer(players[0]);
    advanceAfterAction();
  }

  function humanRaise() {
    if (!isHumanTurn()) {
      return;
    }

    const player = players[0];
    const minTarget = getMinimumRaiseTarget(player);
    const maxTarget = player.currentBet + player.chips;
    const requestedTarget = Number(els.raiseInput.value);

    if (maxTarget < minTarget) {
      state.message = "筹码不足，无法合法加注";
      updateUI();
      return;
    }

    if (!Number.isFinite(requestedTarget) || requestedTarget < minTarget || requestedTarget > maxTarget) {
      state.message = `加注金额需在 ${minTarget} 到 ${maxTarget} 之间`;
      updateUI();
      return;
    }

    raisePlayer(player, requestedTarget);
    advanceAfterAction();
  }

  function humanAllIn() {
    if (!isHumanTurn()) {
      return;
    }
    allInPlayer(players[0]);
    advanceAfterAction();
  }

  function foldPlayer(player) {
    player.folded = true;
    player.acted = true;
    player.status = "Fold";
    state.message = `${player.name} 弃牌`;
    addLog(`${player.name} folds`);
  }

  function checkPlayer(player) {
    player.acted = true;
    player.status = "Check";
    state.message = `${player.name} 过牌`;
    addLog(`${player.name} checks`);
  }

  function callPlayer(player) {
    const callAmount = getCallAmount(player);
    const paid = commitChips(player, callAmount);
    player.acted = true;
    if (paid < callAmount || player.allIn) {
      player.status = "All-in";
      state.message = `${player.name} All-in 跟注 ${paid}`;
      addLog(`${player.name} all-in calls ${paid}`);
    } else {
      player.status = "Call";
      state.message = `${player.name} 跟注 ${paid}`;
      addLog(`${player.name} calls ${paid}`);
    }
  }

  function raisePlayer(player, targetBet) {
    const oldCurrentBet = state.currentBet;
    const cappedTarget = Math.min(targetBet, player.currentBet + player.chips);
    const paid = commitChips(player, cappedTarget - player.currentBet);

    if (player.currentBet > oldCurrentBet) {
      const raiseSize = player.currentBet - oldCurrentBet;
      if (raiseSize >= state.minRaise) {
        state.minRaise = Math.max(BIG_BLIND, raiseSize);
      }
      state.currentBet = player.currentBet;
      players.forEach((other) => {
        if (other !== player && canStillAct(other)) {
          other.acted = false;
        }
      });
      player.acted = true;
      player.status = player.allIn ? "All-in" : "Raise";
      state.message = `${player.name} 加注至 ${player.currentBet}`;
      addLog(`${player.name} raises to ${player.currentBet}`);
    } else if (paid > 0) {
      player.acted = true;
      player.status = player.allIn ? "All-in" : "Call";
      state.message = `${player.name} 跟注 ${paid}`;
      addLog(`${player.name} calls ${paid}`);
    }
  }

  function allInPlayer(player) {
    const oldCurrentBet = state.currentBet;
    const targetBet = player.currentBet + player.chips;
    const paid = commitChips(player, player.chips);
    player.acted = true;
    player.status = "All-in";

    if (player.currentBet > oldCurrentBet) {
      const raiseSize = player.currentBet - oldCurrentBet;
      if (raiseSize >= state.minRaise) {
        state.minRaise = Math.max(BIG_BLIND, raiseSize);
      }
      state.currentBet = player.currentBet;
      players.forEach((other) => {
        if (other !== player && canStillAct(other)) {
          other.acted = false;
        }
      });
      state.message = `${player.name} 全下至 ${targetBet}`;
      addLog(`${player.name} moves all-in to ${targetBet}`);
    } else {
      state.message = `${player.name} 全下跟注 ${paid}`;
      addLog(`${player.name} all-in calls ${paid}`);
    }
  }

  function advanceAfterAction() {
    if (!state.handInProgress) {
      updateUI();
      return;
    }

    if (countNotFolded() === 1) {
      const winner = players.find((player) => !player.folded);
      awardPotTo(winner, `${winner.name} 获胜`);
      updateUI();
      return;
    }

    if (isBettingRoundComplete()) {
      advanceStage();
      return;
    }

    state.activeIndex = nextActionableIndex(state.activeIndex);
    updateUI();
    processAiTurns();
  }

  function processAiTurns() {
    let safety = 0;
    while (state.handInProgress && !isHumanTurn() && safety < 40) {
      if (countNotFolded() === 1) {
        const winner = players.find((player) => !player.folded);
        awardPotTo(winner, `${winner.name} 获胜`);
        break;
      }

      if (isBettingRoundComplete()) {
        advanceStage();
        return;
      }

      const actor = players[state.activeIndex];
      if (!actor || actor.human || !needsAction(actor)) {
        state.activeIndex = nextActionableIndex(state.activeIndex);
        safety += 1;
        continue;
      }

      const decision = decideAiAction(actor);
      applyAiDecision(actor, decision);

      if (countNotFolded() === 1) {
        const winner = players.find((player) => !player.folded);
        awardPotTo(winner, `${winner.name} 获胜`);
        break;
      }

      if (isBettingRoundComplete()) {
        advanceStage();
        return;
      }

      state.activeIndex = nextActionableIndex(state.activeIndex);
      safety += 1;
    }
    updateUI();
  }

  function applyAiDecision(ai, decision) {
    if (decision.type === "fold") {
      foldPlayer(ai);
    } else if (decision.type === "check") {
      checkPlayer(ai);
    } else if (decision.type === "call") {
      callPlayer(ai);
    } else if (decision.type === "raise") {
      raisePlayer(ai, decision.target);
    } else {
      allInPlayer(ai);
    }
  }

  function advanceStage() {
    if (!state.handInProgress) {
      updateUI();
      return;
    }

    if (countNotFolded() === 1) {
      const winner = players.find((player) => !player.folded);
      awardPotTo(winner, `${winner.name} 获胜`);
      updateUI();
      return;
    }

    if (state.stage === "River") {
      showdown();
      return;
    }

    if (state.stage === "Pre-flop") {
      state.stage = "Flop";
      dealCommunityCards(3);
      state.message = "Flop 发出";
      addLog("Flop 发出");
    } else if (state.stage === "Flop") {
      state.stage = "Turn";
      dealCommunityCards(1);
      state.message = "Turn 发出";
      addLog("Turn 发出");
    } else if (state.stage === "Turn") {
      state.stage = "River";
      dealCommunityCards(1);
      state.message = "River 发出";
      addLog("River 发出");
    }

    startBettingRound();
  }

  function startBettingRound() {
    state.currentBet = 0;
    state.minRaise = BIG_BLIND;
    players.forEach((player) => {
      player.currentBet = 0;
      player.acted = false;
      if (!player.folded && !player.allIn && player.chips > 0) {
        player.status = "Waiting";
      }
    });

    if (countActionablePlayers() <= 1 && countNotFolded() > 1) {
      dealRemainingCommunity();
      showdown();
      return;
    }

    state.activeIndex = nextActionableIndex(state.dealerIndex);
    if (state.activeIndex === -1) {
      dealRemainingCommunity();
      showdown();
      return;
    }

    updateUI();
    processAiTurns();
  }

  function showdown() {
    dealRemainingCommunity();
    state.stage = "Showdown";
    state.showdown = true;

    const contenders = players.filter((player) => !player.folded && player.hole.length === 2);
    contenders.forEach((player) => {
      player.bestHand = evaluateBestHand([...player.hole, ...state.community]);
      player.status = player.bestHand.name;
    });

    let winners = [];
    contenders.forEach((player) => {
      if (winners.length === 0) {
        winners = [player];
        return;
      }
      const comparison = compareHands(player.bestHand, winners[0].bestHand);
      if (comparison > 0) {
        winners = [player];
      } else if (comparison === 0) {
        winners.push(player);
      }
    });

    const share = Math.floor(state.pot / winners.length);
    let remainder = state.pot % winners.length;
    winners.forEach((winner) => {
      winner.chips += share;
      if (remainder > 0) {
        winner.chips += 1;
        remainder -= 1;
      }
    });

    if (winners.length > 1) {
      state.message = `多人平分底池：${winners.map((winner) => winner.name).join("、")}`;
      addLog(`多人平分底池：${winners.map((winner) => winner.name).join(", ")}`);
    } else {
      state.message = `${winners[0].name} 获胜：${winners[0].bestHand.name}`;
      addLog(`${winners[0].name} wins with ${winners[0].bestHand.name}`);
    }

    state.pot = 0;
    state.handInProgress = false;
    state.activeIndex = -1;
    updateUI();
  }

  function awardPotTo(winner, message) {
    winner.chips += state.pot;
    winner.status = "Win";
    state.message = `${message}，赢得底池 ${state.pot}`;
    addLog(`${winner.name} wins pot ${state.pot}`);
    state.pot = 0;
    state.handInProgress = false;
    state.activeIndex = -1;
  }

  function dealCommunityCards(count) {
    for (let i = 0; i < count; i += 1) {
      const card = CardSystem.drawCard(state.deck);
      if (card) {
        state.community.push(card);
      }
    }
  }

  function dealRemainingCommunity() {
    while (state.community.length < 5) {
      dealCommunityCards(1);
    }
  }

  function decideAiAction(ai) {
    const callAmount = getCallAmount(ai);
    const strengthInfo = state.stage === "Pre-flop"
      ? { score: evaluatePreflopStrength(ai.hole), draw: false, hand: null }
      : evaluatePostflopStrength(ai.hole, state.community);
    const style = ai.style;
    const potOdds = callAmount > 0 ? callAmount / Math.max(1, state.pot + callAmount) : 0;
    const pressure = callAmount / Math.max(1, ai.chips + ai.currentBet);
    const noise = (Math.random() - 0.5) * 0.08;
    const score = clamp(strengthInfo.score + noise - style.tightness * 0.04, 0, 1);
    const canRaise = canPlayerRaise(ai);
    const lowStack = ai.chips <= BIG_BLIND * 3;

    if (lowStack && score > 0.52 && ai.chips > 0) {
      return { type: "allin" };
    }

    if (callAmount === 0) {
      if (canRaise && (score > 0.72 || Math.random() < style.aggression * score * 0.32)) {
        return { type: "raise", target: chooseRaiseTarget(ai, score) };
      }
      if (canRaise && Math.random() < style.bluffRate) {
        return { type: "raise", target: chooseRaiseTarget(ai, 0.42) };
      }
      return { type: "check" };
    }

    if (score > 0.78) {
      if (canRaise && Math.random() < style.aggression * 0.7) {
        return { type: "raise", target: chooseRaiseTarget(ai, score) };
      }
      return { type: ai.chips <= callAmount ? "allin" : "call" };
    }

    const drawBonus = strengthInfo.draw ? 0.14 : 0;
    const callScore = score + drawBonus + style.callTolerance * 0.28 - style.tightness * 0.18 - pressure * 0.55;
    const potOddsGood = potOdds < score + drawBonus + 0.08;

    if (callScore > 0.46 || potOddsGood) {
      const semiBluff = strengthInfo.draw && canRaise && Math.random() < style.aggression * 0.28;
      if (semiBluff) {
        return { type: "raise", target: chooseRaiseTarget(ai, Math.max(score, 0.58)) };
      }
      return { type: ai.chips <= callAmount ? "allin" : "call" };
    }

    if (canRaise && Math.random() < style.bluffRate * Math.max(0.2, 1 - pressure)) {
      return { type: "raise", target: chooseRaiseTarget(ai, 0.45) };
    }

    return { type: "fold" };
  }

  function chooseRaiseTarget(player, strength) {
    const minTarget = getMinimumRaiseTarget(player);
    const maxTarget = player.currentBet + player.chips;
    const potPressure = Math.max(BIG_BLIND, Math.floor(state.pot * (0.25 + strength * 0.35)));
    const target = Math.max(minTarget, state.currentBet + state.minRaise + potPressure);
    const rounded = Math.ceil(target / 10) * 10;
    return Math.min(maxTarget, rounded);
  }

  function evaluatePreflopStrength(holeCards) {
    if (holeCards.length !== 2) {
      return 0;
    }

    const [a, b] = [...holeCards].sort((left, right) => right.value - left.value);
    const high = a.value;
    const low = b.value;
    const pair = a.rank === b.rank;
    const suited = a.suit === b.suit;
    const gap = Math.abs(high - low) - 1;

    let score = (high + low) / 28 * 0.42;

    if (pair) {
      score = 0.52 + high / 14 * 0.36;
      if (high >= 12) {
        score += 0.08;
      }
    }

    if (high === 14) {
      score += 0.12 + low / 14 * 0.08;
    } else if (high >= 11) {
      score += 0.07;
    }

    if (suited) {
      score += 0.06;
    }

    if (!pair) {
      if (gap <= 0) {
        score += 0.08;
      } else if (gap === 1) {
        score += 0.05;
      } else if (gap === 2) {
        score += 0.02;
      } else if (gap >= 5) {
        score -= 0.08;
      }
    }

    if (high < 9 && low < 8 && !suited && gap >= 3) {
      score -= 0.12;
    }

    if (pair && high >= 12) {
      score = Math.max(score, 0.88);
    }
    if (high === 14 && low >= 12) {
      score = Math.max(score, suited ? 0.84 : 0.78);
    }

    return clamp(score, 0.08, 0.98);
  }

  function evaluatePostflopStrength(holeCards, communityCards) {
    const cards = [...holeCards, ...communityCards];
    const hand = evaluateBestHand(cards);
    const flushDraw = hasFlushDraw(cards) && hand.category < 5;
    const straightDraw = getStraightDrawInfo(cards);
    const draw = flushDraw || straightDraw.openEnded || straightDraw.gutshot;

    const baseByCategory = [0.18, 0.36, 0.56, 0.65, 0.76, 0.82, 0.9, 0.96, 0.99, 1];
    let score = baseByCategory[hand.category] || 0.18;
    const primaryRank = hand.ranks[0] || 0;
    score += primaryRank / 14 * 0.05;

    if (flushDraw) {
      score += 0.13;
    }
    if (straightDraw.openEnded) {
      score += 0.12;
    } else if (straightDraw.gutshot) {
      score += 0.07;
    }

    if (hand.category === 0) {
      const highHole = Math.max(...holeCards.map((card) => card.value));
      score += highHole >= 13 ? 0.06 : 0;
    }

    return {
      score: clamp(score, 0.05, 1),
      draw,
      hand,
      flushDraw,
      straightDraw
    };
  }

  function hasFlushDraw(cards) {
    const counts = new Map();
    cards.forEach((card) => {
      counts.set(card.suit, (counts.get(card.suit) || 0) + 1);
    });
    return [...counts.values()].some((count) => count >= 4);
  }

  function getStraightDrawInfo(cards) {
    const values = new Set(cards.map((card) => card.value));
    if (values.has(14)) {
      values.add(1);
    }

    let openEnded = false;
    let gutshot = false;
    const sequences = [
      [14, 13, 12, 11, 10],
      [13, 12, 11, 10, 9],
      [12, 11, 10, 9, 8],
      [11, 10, 9, 8, 7],
      [10, 9, 8, 7, 6],
      [9, 8, 7, 6, 5],
      [8, 7, 6, 5, 4],
      [7, 6, 5, 4, 3],
      [6, 5, 4, 3, 2],
      [5, 4, 3, 2, 1]
    ];

    sequences.forEach((sequence) => {
      const present = sequence.filter((value) => values.has(value));
      if (present.length === 4) {
        const missing = sequence.find((value) => !values.has(value));
        const missingAtEdge = missing === sequence[0] || missing === sequence[sequence.length - 1];
        if (missingAtEdge && sequence[0] < 14 && sequence[sequence.length - 1] > 1) {
          openEnded = true;
        } else {
          gutshot = true;
        }
      }
    });

    return { openEnded, gutshot };
  }

  function evaluateBestHand(cards) {
    if (cards.length < 5) {
      return {
        category: 0,
        name: "High Card",
        ranks: cards.map((card) => card.value).sort((a, b) => b - a),
        cards: [...cards]
      };
    }

    const combinations = getCombinations(cards, 5);
    let best = null;
    combinations.forEach((combo) => {
      const hand = evaluateFiveCardHand(combo);
      if (!best || compareHands(hand, best) > 0) {
        best = hand;
      }
    });
    return best;
  }

  function evaluateFiveCardHand(cards) {
    const values = cards.map((card) => card.value).sort((a, b) => b - a);
    const counts = new Map();
    values.forEach((value) => {
      counts.set(value, (counts.get(value) || 0) + 1);
    });

    const flush = cards.every((card) => card.suit === cards[0].suit);
    const straightHigh = getStraightHigh(values);
    const groups = [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || b.value - a.value);

    if (flush && straightHigh) {
      const royal = straightHigh === 14 && values.includes(10);
      return buildHand(royal ? 9 : 8, royal ? [14] : [straightHigh], cards);
    }

    if (groups[0].count === 4) {
      const kicker = groups.find((group) => group.count === 1).value;
      return buildHand(7, [groups[0].value, kicker], cards);
    }

    if (groups[0].count === 3 && groups[1].count === 2) {
      return buildHand(6, [groups[0].value, groups[1].value], cards);
    }

    if (flush) {
      return buildHand(5, values, cards);
    }

    if (straightHigh) {
      return buildHand(4, [straightHigh], cards);
    }

    if (groups[0].count === 3) {
      const kickers = groups.filter((group) => group.count === 1).map((group) => group.value).sort((a, b) => b - a);
      return buildHand(3, [groups[0].value, ...kickers], cards);
    }

    const pairs = groups.filter((group) => group.count === 2).map((group) => group.value).sort((a, b) => b - a);
    if (pairs.length === 2) {
      const kicker = groups.find((group) => group.count === 1).value;
      return buildHand(2, [pairs[0], pairs[1], kicker], cards);
    }

    if (pairs.length === 1) {
      const kickers = groups.filter((group) => group.count === 1).map((group) => group.value).sort((a, b) => b - a);
      return buildHand(1, [pairs[0], ...kickers], cards);
    }

    return buildHand(0, values, cards);
  }

  function buildHand(category, ranks, cards) {
    return {
      category,
      name: HAND_NAMES[category],
      ranks,
      cards: [...cards]
    };
  }

  function getStraightHigh(values) {
    const unique = [...new Set(values)].sort((a, b) => b - a);
    if (unique.includes(14)) {
      unique.push(1);
    }

    for (let i = 0; i <= unique.length - 5; i += 1) {
      const slice = unique.slice(i, i + 5);
      const straight = slice.every((value, index) => index === 0 || slice[index - 1] - value === 1);
      if (straight) {
        return slice[0] === 14 && slice[1] === 5 ? 5 : slice[0];
      }
    }

    return 0;
  }

  function compareHands(handA, handB) {
    if (handA.category !== handB.category) {
      return handA.category > handB.category ? 1 : -1;
    }

    const length = Math.max(handA.ranks.length, handB.ranks.length);
    for (let i = 0; i < length; i += 1) {
      const a = handA.ranks[i] || 0;
      const b = handB.ranks[i] || 0;
      if (a !== b) {
        return a > b ? 1 : -1;
      }
    }
    return 0;
  }

  function getCombinations(cards, size) {
    const result = [];
    function walk(start, combo) {
      if (combo.length === size) {
        result.push([...combo]);
        return;
      }
      for (let i = start; i <= cards.length - (size - combo.length); i += 1) {
        combo.push(cards[i]);
        walk(i + 1, combo);
        combo.pop();
      }
    }
    walk(0, []);
    return result;
  }

  function isBettingRoundComplete() {
    if (!state.handInProgress || countNotFolded() <= 1) {
      return true;
    }
    const actionable = players.filter(canStillAct);
    if (actionable.length === 0) {
      return true;
    }
    return actionable.every((player) => player.acted && player.currentBet === state.currentBet);
  }

  function canStillAct(player) {
    return !player.folded && !player.allIn && player.chips > 0;
  }

  function needsAction(player) {
    return canStillAct(player) && (!player.acted || player.currentBet < state.currentBet);
  }

  function countNotFolded() {
    return players.filter((player) => !player.folded && player.hole.length === 2).length;
  }

  function countActionablePlayers() {
    return players.filter(canStillAct).length;
  }

  function getCallAmount(player) {
    return Math.max(0, state.currentBet - player.currentBet);
  }

  function getMinimumRaiseTarget(player) {
    if (state.currentBet === 0) {
      return Math.max(BIG_BLIND, state.minRaise);
    }
    return state.currentBet + state.minRaise;
  }

  function canPlayerRaise(player) {
    if (!canStillAct(player)) {
      return false;
    }
    return player.currentBet + player.chips >= getMinimumRaiseTarget(player);
  }

  function isHumanTurn() {
    return state.handInProgress && state.activeIndex === 0 && needsAction(players[0]);
  }

  function nextPlayerWithChips(fromIndex) {
    for (let i = 1; i <= players.length; i += 1) {
      const index = (fromIndex + i + players.length) % players.length;
      if (players[index].chips > 0) {
        return index;
      }
    }
    return 0;
  }

  function nextActionableIndex(fromIndex) {
    for (let i = 1; i <= players.length; i += 1) {
      const index = (fromIndex + i + players.length) % players.length;
      if (needsAction(players[index])) {
        return index;
      }
    }
    return -1;
  }

  function addLog(entry) {
    state.log.unshift(entry);
    state.log = state.log.slice(0, 10);
  }

  function updateUI() {
    if (!state.initialized) {
      return;
    }

    els.stage.textContent = state.stage;
    els.active.textContent = state.activeIndex >= 0 ? players[state.activeIndex].name : "-";
    els.pot.textContent = state.pot;
    els.potCenter.textContent = state.pot;
    els.currentBet.textContent = state.currentBet;
    els.minRaise.textContent = state.minRaise;
    els.status.textContent = state.message;
    els.status.classList.toggle("is-final", !state.handInProgress && players[0].hole.length > 0);

    renderCommunity();
    renderSeat(players[0], {
      cardsEl: els.playerCards,
      chipsEl: els.playerChips,
      betEl: els.playerBet,
      statusEl: els.playerStatus,
      seatEl: document.querySelector(".player-seat"),
      reveal: true
    });
    renderSeat(players[1], {
      cardsEl: els.ai1Cards,
      chipsEl: els.ai1Chips,
      betEl: els.ai1Bet,
      statusEl: els.ai1Status,
      seatEl: els.ai1Seat,
      reveal: state.showdown && !players[1].folded
    });
    renderSeat(players[2], {
      cardsEl: els.ai2Cards,
      chipsEl: els.ai2Chips,
      betEl: els.ai2Bet,
      statusEl: els.ai2Status,
      seatEl: els.ai2Seat,
      reveal: state.showdown && !players[2].folded
    });

    els.playerBest.textContent = getPlayerBestLabel();
    renderLog();
    updateControls();
  }

  function renderCommunity() {
    els.community.innerHTML = "";
    state.community.forEach((card) => {
      els.community.appendChild(CardSystem.renderCard(card));
    });
    for (let i = state.community.length; i < 5; i += 1) {
      els.community.appendChild(CardSystem.renderPlaceholderCard());
    }
  }

  function renderSeat(player, config) {
    config.cardsEl.innerHTML = "";
    if (player.hole.length === 0) {
      config.cardsEl.appendChild(CardSystem.renderPlaceholderCard());
      config.cardsEl.appendChild(CardSystem.renderPlaceholderCard());
    } else {
      player.hole.forEach((card) => {
        config.cardsEl.appendChild(CardSystem.renderCard(card, {
          compact: !player.human,
          faceDown: !config.reveal
        }));
      });
    }

    config.chipsEl.textContent = player.chips;
    config.betEl.textContent = player.currentBet;
    config.statusEl.textContent = player.chips === 0 && !state.handInProgress ? "Bust / All-in" : player.status;
    config.seatEl.classList.toggle("is-active", state.activeIndex === players.indexOf(player));
    config.seatEl.classList.toggle("is-folded", player.folded);
    config.seatEl.classList.toggle("is-dealer", state.dealerIndex === players.indexOf(player));
  }

  function renderLog() {
    els.log.innerHTML = "";
    state.log.forEach((entry) => {
      const item = document.createElement("li");
      item.textContent = entry;
      els.log.appendChild(item);
    });
  }

  function getPlayerBestLabel() {
    const player = players[0];
    if (player.folded) {
      return "Folded";
    }
    if (player.bestHand) {
      return player.bestHand.name;
    }
    if (player.hole.length + state.community.length >= 5) {
      return evaluateBestHand([...player.hole, ...state.community]).name;
    }
    if (player.hole.length === 2) {
      return `Pre-flop ${Math.round(evaluatePreflopStrength(player.hole) * 100)}%`;
    }
    return "-";
  }

  function updateControls() {
    const player = players[0];
    const humanTurn = isHumanTurn();
    const callAmount = getCallAmount(player);
    const minTarget = getMinimumRaiseTarget(player);
    const maxTarget = player.currentBet + player.chips;
    const canRaise = humanTurn && canPlayerRaise(player);

    els.fold.disabled = !humanTurn;
    els.check.disabled = !humanTurn || callAmount > 0;
    els.call.disabled = !humanTurn || callAmount === 0;
    els.raise.disabled = !canRaise;
    els.allin.disabled = !humanTurn || player.chips <= 0;
    els.newHand.disabled = false;
    els.reset.disabled = false;

    els.call.textContent = callAmount > 0
      ? (player.chips <= callAmount ? `All-in Call ${player.chips}` : `Call ${callAmount}`)
      : "Call 跟注";

    els.raiseInput.min = String(Math.min(minTarget, maxTarget));
    els.raiseInput.max = String(maxTarget);
    els.raiseInput.step = "10";
    if (!humanTurn || maxTarget < minTarget) {
      els.raiseInput.value = String(Math.max(0, maxTarget));
      els.raiseInput.disabled = true;
    } else {
      const currentValue = Number(els.raiseInput.value);
      if (!Number.isFinite(currentValue) || currentValue < minTarget || currentValue > maxTarget) {
        els.raiseInput.value = String(Math.min(maxTarget, minTarget));
      }
      els.raiseInput.disabled = false;
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  window.HoldemGame = {
    init,
    start,
    newHand,
    resetChips,
    evaluatePreflopStrength,
    evaluatePostflopStrength,
    evaluateFiveCardHand,
    evaluateBestHand,
    compareHands
  };
})();
