(function () {
  "use strict";

  const screens = {
    home: document.getElementById("home-screen"),
    blackjack: document.getElementById("blackjack-screen"),
    holdem: document.getElementById("holdem-screen")
  };

  const modal = document.getElementById("rules-modal");
  const rulesImage = document.getElementById("rules-image");

  const rulesContent = {
    blackjack: {
      image: "assets/rules/blackjack-rules.png",
      alt: "21点规则图"
    },
    holdem: {
      image: "assets/rules/holdem-rules.png",
      alt: "德州扑克规则图"
    }
  };

  function init() {
    document.querySelectorAll("[data-start-game]").forEach((button) => {
      button.addEventListener("click", () => showScreen(button.dataset.startGame));
    });

    document.querySelectorAll("[data-go-home]").forEach((button) => {
      button.addEventListener("click", () => showScreen("home"));
    });

    document.querySelectorAll("[data-open-rules]").forEach((button) => {
      button.addEventListener("click", () => openRules(button.dataset.openRules));
    });

    document.querySelectorAll("[data-close-modal]").forEach((element) => {
      element.addEventListener("click", closeRules);
    });

    document.querySelectorAll(".game-cover img").forEach((image) => {
      image.addEventListener("error", () => {
        image.closest(".game-cover").classList.add("is-missing");
        image.remove();
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.classList.contains("is-open")) {
        closeRules();
      }
    });

    BlackjackGame.init();
    HoldemGame.init();
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([screenName, screen]) => {
      screen.classList.toggle("is-active", screenName === name);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (name === "blackjack") {
      BlackjackGame.start();
    } else if (name === "holdem") {
      HoldemGame.start();
    }
  }

  function openRules(kind) {
    const content = rulesContent[kind];
    if (!content) {
      return;
    }

    rulesImage.hidden = false;
    rulesImage.src = content.image;
    rulesImage.alt = content.alt;
    rulesImage.onerror = () => {
      rulesImage.hidden = true;
    };

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeRules() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  window.CardHub = {
    showScreen,
    openRules,
    closeRules
  };

  init();
})();
