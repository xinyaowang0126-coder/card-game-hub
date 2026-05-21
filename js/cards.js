(function () {
  "use strict";

  const SUITS = ["spades", "hearts", "diamonds", "clubs"];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const RANK_VALUES = {
    A: 14,
    "2": 2,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
    "7": 7,
    "8": 8,
    "9": 9,
    "10": 10,
    J: 11,
    Q: 12,
    K: 13
  };

  const CARD_BACK_IMAGE = "assets/cards/card-back.png";

  // Current local card-face assets discovered in assets/cards. Missing ranks use CSS fallback cards.
  const CARD_IMAGE_MAP = {
    "J-spades": "assets/cards/J-spades.png",
    "J-hearts": "assets/cards/J-hearts.png",
    "J-diamonds": "assets/cards/J-diamonds.png",
    "J-clubs": "assets/cards/J-clubs.png",
    "Q-spades": "assets/cards/Q-spades.png",
    "Q-hearts": "assets/cards/Q-hearts.png",
    "Q-diamonds": "assets/cards/Q-diamonds.png",
    "Q-clubs": "assets/cards/Q-clubs.png",
    "K-spades": "assets/cards/K-spades.png",
    "K-hearts": "assets/cards/K-hearts.png",
    "K-diamonds": "assets/cards/K-diamonds.png",
    "K-clubs": "assets/cards/K-clubs.png"
  };

  const SUIT_SYMBOLS = {
    spades: "♠",
    hearts: "♥",
    diamonds: "♦",
    clubs: "♣"
  };

  function cardKey(card) {
    return `${card.rank}-${card.suit}`;
  }

  function createDeck() {
    const deck = [];
    SUITS.forEach((suit) => {
      RANKS.forEach((rank) => {
        const card = {
          rank,
          suit,
          value: RANK_VALUES[rank],
          image: CARD_IMAGE_MAP[`${rank}-${suit}`] || null
        };
        deck.push(card);
      });
    });
    return deck;
  }

  function shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function drawCard(deck) {
    return deck.pop() || null;
  }

  function getCardImage(card) {
    if (!card) {
      return null;
    }
    return CARD_IMAGE_MAP[cardKey(card)] || card.image || null;
  }

  function getSuitSymbol(suit) {
    return SUIT_SYMBOLS[suit] || "?";
  }

  function getSuitColor(suit) {
    return suit === "hearts" || suit === "diamonds" ? "red" : "black";
  }

  function formatCard(card) {
    if (!card) {
      return "Unknown card";
    }
    return `${card.rank} ${getSuitSymbol(card.suit)}`;
  }

  function buildFallbackFace(card) {
    const face = document.createElement("div");
    face.className = "card-fallback";

    const top = document.createElement("span");
    top.className = "card-corner card-corner--top";
    top.textContent = card.rank;

    const center = document.createElement("span");
    center.className = "card-suit";
    center.textContent = getSuitSymbol(card.suit);

    const bottom = document.createElement("span");
    bottom.className = "card-corner card-corner--bottom";
    bottom.textContent = card.rank;

    face.append(top, center, bottom);
    return face;
  }

  function renderCard(card, options = {}) {
    if (!card || options.faceDown) {
      return renderCardBack(options);
    }

    const element = document.createElement("div");
    element.className = `playing-card ${getSuitColor(card.suit)} deal-in`;
    if (options.compact) {
      element.classList.add("playing-card--compact");
    }
    element.setAttribute("aria-label", formatCard(card));

    const fallback = buildFallbackFace(card);
    element.appendChild(fallback);

    const imagePath = getCardImage(card);
    if (imagePath) {
      const image = document.createElement("img");
      image.className = "card-image";
      image.src = imagePath;
      image.alt = formatCard(card);
      image.loading = "lazy";
      image.addEventListener("error", () => {
        image.remove();
        element.classList.add("uses-fallback");
      });
      element.appendChild(image);
    } else {
      element.classList.add("uses-fallback");
    }

    return element;
  }

  function renderCardBack(options = {}) {
    const element = document.createElement("div");
    element.className = "playing-card playing-card--back deal-in";
    if (options.compact) {
      element.classList.add("playing-card--compact");
    }
    element.setAttribute("aria-label", "Hidden card");

    const fallback = document.createElement("div");
    fallback.className = "card-back-fallback";
    fallback.setAttribute("aria-hidden", "true");
    element.appendChild(fallback);

    const image = document.createElement("img");
    image.className = "card-image";
    image.src = CARD_BACK_IMAGE;
    image.alt = "Card back";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.remove();
      element.classList.add("uses-fallback");
    });
    element.appendChild(image);
    return element;
  }

  function renderPlaceholderCard() {
    const element = document.createElement("div");
    element.className = "playing-card playing-card--placeholder";
    element.setAttribute("aria-hidden", "true");
    return element;
  }

  window.CardSystem = {
    SUITS,
    RANKS,
    RANK_VALUES,
    CARD_IMAGE_MAP,
    createDeck,
    shuffleDeck,
    drawCard,
    getCardImage,
    renderCard,
    renderCardBack,
    renderPlaceholderCard,
    getSuitSymbol,
    getSuitColor,
    formatCard
  };
})();
