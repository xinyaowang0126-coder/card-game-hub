(function (global) {
  "use strict";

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

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  const api = {
    HAND_NAMES,
    evaluatePreflopStrength,
    evaluatePostflopStrength,
    evaluateFiveCardHand,
    evaluateBestHand,
    compareHands,
    hasFlushDraw,
    getStraightDrawInfo
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  global.HoldemRules = api;
})(typeof window !== "undefined" ? window : globalThis);
