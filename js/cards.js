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

  const SUIT_CODES = {
    spades: "S",
    hearts: "H",
    diamonds: "D",
    clubs: "C"
  };

  const CARD_BACK_IMAGE = "assets/cards/card_back.png";

  const CARD_IMAGE_MAP = buildCardImageMap();

  const SUIT_SYMBOLS = {
    spades: "♠",
    hearts: "♥",
    diamonds: "♦",
    clubs: "♣"
  };

  function cardKey(card) {
    return `${card.rank}-${card.suit}`;
  }

  function getCardImagePath(rank, suit) {
    return `assets/cards/${rank}${SUIT_CODES[suit]}.png`;
  }

  function buildCardImageMap() {
    const imageMap = {};
    SUITS.forEach((suit) => {
      RANKS.forEach((rank) => {
        imageMap[`${rank}-${suit}`] = getCardImagePath(rank, suit);
      });
    });
    return imageMap;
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
    top.textContent = `${card.rank}${getSuitSymbol(card.suit)}`;

    const center = document.createElement("span");
    center.className = "card-suit";
    center.textContent = getSuitSymbol(card.suit);

    const bottom = document.createElement("span");
    bottom.className = "card-corner card-corner--bottom";
    bottom.textContent = `${card.rank}${getSuitSymbol(card.suit)}`;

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

    const imagePath = getCardImage(card);
    if (imagePath) {
      element.classList.add("playing-card--image");
      element.classList.add("playing-card--with-art");
      const artFrame = document.createElement("div");
      artFrame.className = "card-art-frame";

      const image = document.createElement("img");
      image.className = "card-art-image";
      image.src = imagePath;
      image.alt = formatCard(card);
      image.loading = "lazy";
      image.addEventListener("error", () => {
        artFrame.remove();
        element.classList.remove("playing-card--image");
        element.classList.remove("playing-card--with-art");
        element.classList.add("uses-fallback");
        element.appendChild(buildFallbackFace(card));
      });
      artFrame.appendChild(image);
      element.appendChild(artFrame);
    } else {
      element.classList.add("uses-fallback");
      element.appendChild(buildFallbackFace(card));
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

    element.classList.add("playing-card--image");

    const backFrame = document.createElement("div");
    backFrame.className = "card-back-frame";

    const image = document.createElement("img");
    image.className = "card-back-image";
    image.src = CARD_BACK_IMAGE;
    image.alt = "Card back";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      backFrame.remove();
      element.classList.remove("playing-card--image");
      element.classList.add("uses-fallback");
      const fallback = document.createElement("div");
      fallback.className = "card-back-fallback";
      fallback.setAttribute("aria-hidden", "true");
      element.appendChild(fallback);
    });
    backFrame.appendChild(image);
    element.appendChild(backFrame);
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
