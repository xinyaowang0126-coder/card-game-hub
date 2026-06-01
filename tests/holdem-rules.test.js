const assert = require("assert");
const HoldemRules = require("../js/holdem-rules.js");

const VALUES = {
  A: 14,
  K: 13,
  Q: 12,
  J: 11,
  "10": 10,
  "9": 9,
  "8": 8,
  "7": 7,
  "6": 6,
  "5": 5,
  "4": 4,
  "3": 3,
  "2": 2
};

function card(rank, suit) {
  return {
    rank,
    suit,
    value: VALUES[rank]
  };
}

function hand(cards) {
  return HoldemRules.evaluateBestHand(cards);
}

function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}

test("royal flush beats straight flush", () => {
  const royal = hand([
    card("A", "spades"),
    card("K", "spades"),
    card("Q", "spades"),
    card("J", "spades"),
    card("10", "spades")
  ]);
  const straightFlush = hand([
    card("9", "hearts"),
    card("8", "hearts"),
    card("7", "hearts"),
    card("6", "hearts"),
    card("5", "hearts")
  ]);

  assert.strictEqual(royal.name, "Royal Flush");
  assert.strictEqual(straightFlush.name, "Straight Flush");
  assert.strictEqual(HoldemRules.compareHands(royal, straightFlush), 1);
});

test("four of a kind beats full house", () => {
  const quads = hand([
    card("9", "spades"),
    card("9", "hearts"),
    card("9", "diamonds"),
    card("9", "clubs"),
    card("2", "clubs")
  ]);
  const fullHouse = hand([
    card("A", "spades"),
    card("A", "hearts"),
    card("A", "diamonds"),
    card("K", "clubs"),
    card("K", "spades")
  ]);

  assert.strictEqual(quads.name, "Four of a Kind");
  assert.strictEqual(fullHouse.name, "Full House");
  assert.strictEqual(HoldemRules.compareHands(quads, fullHouse), 1);
});

test("ace-low straight is five high", () => {
  const wheel = hand([
    card("A", "spades"),
    card("2", "hearts"),
    card("3", "diamonds"),
    card("4", "clubs"),
    card("5", "spades")
  ]);

  assert.strictEqual(wheel.name, "Straight");
  assert.deepStrictEqual(wheel.ranks, [5]);
});

test("same pair compares kickers", () => {
  const acePairKing = hand([
    card("A", "spades"),
    card("A", "hearts"),
    card("K", "diamonds"),
    card("8", "clubs"),
    card("3", "spades")
  ]);
  const acePairQueen = hand([
    card("A", "diamonds"),
    card("A", "clubs"),
    card("Q", "spades"),
    card("8", "hearts"),
    card("3", "diamonds")
  ]);

  assert.strictEqual(acePairKing.name, "One Pair");
  assert.strictEqual(HoldemRules.compareHands(acePairKing, acePairQueen), 1);
});

test("seven-card evaluator chooses best five", () => {
  const best = hand([
    card("A", "spades"),
    card("A", "hearts"),
    card("A", "diamonds"),
    card("A", "clubs"),
    card("K", "spades"),
    card("3", "diamonds"),
    card("2", "clubs")
  ]);

  assert.strictEqual(best.name, "Four of a Kind");
  assert.deepStrictEqual(best.ranks, [14, 13]);
});

test("equivalent hands tie", () => {
  const left = hand([
    card("A", "spades"),
    card("A", "hearts"),
    card("K", "diamonds"),
    card("Q", "clubs"),
    card("J", "spades")
  ]);
  const right = hand([
    card("A", "diamonds"),
    card("A", "clubs"),
    card("K", "hearts"),
    card("Q", "spades"),
    card("J", "diamonds")
  ]);

  assert.strictEqual(HoldemRules.compareHands(left, right), 0);
});

test("preflop strength ranks premium pair above weak offsuit", () => {
  const aces = HoldemRules.evaluatePreflopStrength([
    card("A", "spades"),
    card("A", "hearts")
  ]);
  const sevenTwo = HoldemRules.evaluatePreflopStrength([
    card("7", "clubs"),
    card("2", "diamonds")
  ]);

  assert(aces > sevenTwo);
  assert(aces > 0.88);
});
