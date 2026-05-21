(function () {
  "use strict";

  const BASE_BET = 50;
  const STARTING_CHIPS = 1000;

  const state = {
    initialized: false,
    deck: [],
    playerHand: [],
    dealerHand: [],
    dealerHoleHidden: true,
    chips: STARTING_CHIPS,
    currentBet: BASE_BET,
    playerTurn: false,
    roundOver: true,
    stats: {
      rounds: 0,
      playerWins: 0,
      dealerWins: 0,
      pushes: 0
    },
    message: "点击 New Game 开始。"
  };

  const els = {};

  function init() {
    if (state.initialized) {
      return;
    }

    Object.assign(els, {
      dealerCards: document.getElementById("bj-dealer-cards"),
      playerCards: document.getElementById("bj-player-cards"),
      dealerTotal: document.getElementById("bj-dealer-total"),
      playerTotal: document.getElementById("bj-player-total"),
      status: document.getElementById("bj-status"),
      chips: document.getElementById("bj-chips"),
      bet: document.getElementById("bj-bet"),
      rounds: document.getElementById("bj-rounds"),
      playerWins: document.getElementById("bj-player-wins"),
      dealerWins: document.getElementById("bj-dealer-wins"),
      pushes: document.getElementById("bj-pushes"),
      hit: document.getElementById("bj-hit"),
      stand: document.getElementById("bj-stand"),
      double: document.getElementById("bj-double"),
      newGame: document.getElementById("bj-new")
    });

    els.hit.addEventListener("click", hit);
    els.stand.addEventListener("click", stand);
    els.double.addEventListener("click", doubleDown);
    els.newGame.addEventListener("click", newGame);

    state.initialized = true;
    updateUI();
  }

  function start() {
    init();
    if (state.roundOver && state.playerHand.length === 0) {
      newGame();
    } else {
      updateUI();
    }
  }

  function newGame() {
    if (state.chips < BASE_BET) {
      state.chips = STARTING_CHIPS;
      state.message = "筹码不足，学习模式已将筹码重置到 1000。";
    } else {
      state.message = "你的回合：请选择操作";
    }

    state.deck = CardSystem.shuffleDeck(CardSystem.createDeck());
    state.playerHand = [CardSystem.drawCard(state.deck), CardSystem.drawCard(state.deck)];
    state.dealerHand = [CardSystem.drawCard(state.deck), CardSystem.drawCard(state.deck)];
    state.dealerHoleHidden = true;
    state.currentBet = BASE_BET;
    state.playerTurn = true;
    state.roundOver = false;

    const playerBlackjack = isNaturalBlackjack(state.playerHand);
    const dealerBlackjack = isNaturalBlackjack(state.dealerHand);
    if (playerBlackjack || dealerBlackjack) {
      state.dealerHoleHidden = false;
      if (playerBlackjack && dealerBlackjack) {
        settleRound("push", "玩家和庄家同时 Blackjack，平局");
      } else if (playerBlackjack) {
        settleRound("blackjack", "玩家 Blackjack");
      } else {
        settleRound("dealer", "庄家 Blackjack");
      }
    }

    updateUI();
  }

  function hit() {
    if (!canAct()) {
      return;
    }
    state.playerHand.push(CardSystem.drawCard(state.deck));
    state.message = "你选择了要牌";

    if (calculateHandValue(state.playerHand).total > 21) {
      state.dealerHoleHidden = false;
      settleRound("dealer", "玩家爆牌，庄家获胜");
    }
    updateUI();
  }

  function stand() {
    if (!canAct()) {
      return;
    }
    state.message = "你选择了停牌";
    runDealerTurn();
  }

  function doubleDown() {
    if (!canAct() || !canDouble()) {
      if (state.chips < state.currentBet * 2) {
        state.message = "筹码不足，请重新开始或调整下注";
        updateUI();
      }
      return;
    }

    state.currentBet *= 2;
    state.playerHand.push(CardSystem.drawCard(state.deck));
    state.message = "你选择了双倍下注";

    if (calculateHandValue(state.playerHand).total > 21) {
      state.dealerHoleHidden = false;
      settleRound("dealer", "玩家爆牌，庄家获胜");
      updateUI();
      return;
    }

    runDealerTurn();
  }

  function runDealerTurn() {
    state.playerTurn = false;
    state.dealerHoleHidden = false;

    while (calculateHandValue(state.dealerHand).total < 17) {
      state.dealerHand.push(CardSystem.drawCard(state.deck));
    }

    const dealerTotal = calculateHandValue(state.dealerHand).total;
    const playerTotal = calculateHandValue(state.playerHand).total;

    if (dealerTotal > 21) {
      settleRound("player", "庄家爆牌，玩家获胜");
    } else if (playerTotal > dealerTotal) {
      settleRound("player", "玩家获胜");
    } else if (playerTotal < dealerTotal) {
      settleRound("dealer", "庄家获胜");
    } else {
      settleRound("push", "平局");
    }

    updateUI();
  }

  function settleRound(result, message) {
    if (state.roundOver) {
      return;
    }

    state.roundOver = true;
    state.playerTurn = false;
    state.dealerHoleHidden = false;
    state.stats.rounds += 1;

    if (result === "blackjack") {
      state.chips += Math.floor(state.currentBet * 1.5);
      state.stats.playerWins += 1;
    } else if (result === "player") {
      state.chips += state.currentBet;
      state.stats.playerWins += 1;
    } else if (result === "dealer") {
      state.chips -= state.currentBet;
      state.stats.dealerWins += 1;
    } else {
      state.stats.pushes += 1;
    }

    if (state.chips < 0) {
      state.chips = 0;
    }

    state.message = message;
  }

  function canAct() {
    return state.playerTurn && !state.roundOver;
  }

  function canDouble() {
    return canAct() && state.playerHand.length === 2 && state.chips >= state.currentBet * 2;
  }

  function isNaturalBlackjack(hand) {
    return hand.length === 2 && calculateHandValue(hand).total === 21;
  }

  function calculateHandValue(hand) {
    let total = 0;
    let aces = 0;

    hand.forEach((card) => {
      if (card.rank === "A") {
        total += 11;
        aces += 1;
      } else if (["J", "Q", "K"].includes(card.rank)) {
        total += 10;
      } else {
        total += Number(card.rank);
      }
    });

    while (total > 21 && aces > 0) {
      total -= 10;
      aces -= 1;
    }

    return {
      total,
      soft: aces > 0
    };
  }

  function renderCards(container, cards, options = {}) {
    container.innerHTML = "";
    cards.forEach((card, index) => {
      const faceDown = options.hideSecond && index === 1;
      container.appendChild(CardSystem.renderCard(card, { faceDown }));
    });
  }

  function updateUI() {
    if (!state.initialized) {
      return;
    }

    renderCards(els.dealerCards, state.dealerHand, { hideSecond: state.dealerHoleHidden });
    renderCards(els.playerCards, state.playerHand);

    const dealerVisibleHand = state.dealerHoleHidden ? [state.dealerHand[0]].filter(Boolean) : state.dealerHand;
    els.dealerTotal.textContent = state.dealerHoleHidden
      ? `${calculateHandValue(dealerVisibleHand).total}+?`
      : String(calculateHandValue(state.dealerHand).total);
    els.playerTotal.textContent = String(calculateHandValue(state.playerHand).total);
    els.status.textContent = state.message;
    els.status.classList.toggle("is-final", state.roundOver && state.playerHand.length > 0);

    els.chips.textContent = state.chips;
    els.bet.textContent = state.currentBet;
    els.rounds.textContent = state.stats.rounds;
    els.playerWins.textContent = state.stats.playerWins;
    els.dealerWins.textContent = state.stats.dealerWins;
    els.pushes.textContent = state.stats.pushes;

    els.hit.disabled = !canAct();
    els.stand.disabled = !canAct();
    els.double.disabled = !canDouble();
    els.newGame.disabled = false;
  }

  window.BlackjackGame = {
    init,
    start,
    newGame,
    calculateHandValue
  };
})();
