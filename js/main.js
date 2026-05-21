(function () {
  "use strict";

  const screens = {
    home: document.getElementById("home-screen"),
    blackjack: document.getElementById("blackjack-screen"),
    holdem: document.getElementById("holdem-screen")
  };

  const modal = document.getElementById("rules-modal");
  const rulesTitle = document.getElementById("rules-title");
  const rulesCopy = document.getElementById("rules-copy");
  const rulesImage = document.getElementById("rules-image");

  const rulesContent = {
    blackjack: {
      title: "21点 Blackjack 规则",
      image: "assets/rules/blackjack-rules.png",
      alt: "21点规则图",
      html: `
        <p>目标是让手牌点数尽量接近 21 点，但不能超过。J、Q、K 算 10 点，A 会自动按最优的 1 或 11 计算。</p>
        <ul>
          <li>开局玩家与庄家各两张牌，庄家第二张牌先隐藏。</li>
          <li>玩家可选择 Hit 要牌、Stand 停牌，初始两张牌时可 Double 双倍下注并只补一张牌。</li>
          <li>玩家爆牌立即失败；玩家停牌后庄家补牌到至少 17 点，软 17 停牌。</li>
          <li>Natural Blackjack 按 1.5 倍下注奖励；普通获胜赢 1 倍下注，失败扣除下注，平局不变。</li>
        </ul>
      `
    },
    holdem: {
      title: "德州扑克 Texas Hold'em 规则",
      image: "assets/rules/holdem-rules.png",
      alt: "德州扑克规则图",
      html: `
        <p>每名玩家拿到 2 张手牌，与最多 5 张公共牌组合，从 7 张牌中选出最佳 5 张牌比大小。</p>
        <ul>
          <li>本游戏为 1 名玩家加 2 名 AI，小盲 10、大盲 20，庄家按钮每手轮转。</li>
          <li>牌局依次经过 Pre-flop、Flop、Turn、River 和 Showdown，每个阶段都有下注轮。</li>
          <li>可执行 Fold、Check、Call、Raise 与 All-in；若只剩一名未弃牌玩家，该玩家立即赢得底池。</li>
          <li>牌型从高到低包含 Royal Flush、Straight Flush、Four of a Kind、Full House、Flush、Straight、Three of a Kind、Two Pair、One Pair、High Card。</li>
        </ul>
      `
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

    rulesTitle.textContent = content.title;
    rulesCopy.innerHTML = content.html;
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
