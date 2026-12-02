import {
  ACHIEVEMENTS,
  ACHIEVEMENT_BONUS,
  ACHIEVEMENT_CATEGORIES,
  AD_BOOST,
  BUY_MODES,
  MILESTONE_MULTIPLIER,
  RESEARCH,
  TOAST_DURATION_MS,
  UPGRADES,
} from "./config.js";
import {
  achievementMultiplier,
  achievementProgress,
  autoRate,
  availableResearch,
  bulkCost,
  clickPower,
  createInitialState,
  hasAchievement,
  isUnlocked,
  milestoneMultiplier,
  milestoneProgress,
  nextMilestone,
  ownedCount,
  purchaseQuantity,
  totalUpgrades,
  unitAmount,
  unlockThreshold,
} from "./state.js";
import { formatNumber } from "./format.js";

const MEDAL = "★";
const BONUS_PERCENT = Math.round(ACHIEVEMENT_BONUS * 100);

const byId = (id) => document.getElementById(id);

// DOM'u yalnızca değer değiştiğinde güncelle; her karede çağrılıyor.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function setWidth(element, fraction) {
  const width = `${Math.round(fraction * 100)}%`;
  if (element.style.width !== width) element.style.width = width;
}

const buyModeLabel = (mode) => (mode === "max" ? "MAX" : `×${mode}`);

/** 125 -> "2:05" */
function formatDuration(seconds) {
  const total = Math.ceil(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// Yükseltme kartındaki rozet: etkinin kısa özeti.
const RESEARCH_BADGES = {
  producer: (effect) => `×${effect.value}`,
  click: (effect) => `×${effect.value}`,
  global: (effect) => `×${effect.value}`,
  clickFromAuto: (effect) => `+${effect.value * 100}%`,
  comboTime: (effect) => `+${effect.value}s`,
  shimmerDelay: () => "★",
  boostTime: () => "★",
  lucky: () => "★",
};

function createResearchItem(research) {
  const li = document.createElement("li");
  li.innerHTML = `
    <button class="research-item" data-id="${research.id}">
      <span class="research-badge">${RESEARCH_BADGES[research.effect.type](research.effect)}</span>
      <span class="research-body">
        <span class="research-name">${research.name}</span>
        <span class="research-desc">${research.desc}</span>
      </span>
      <span class="research-cost">${formatNumber(research.cost)} gold</span>
    </button>`;
  return li;
}

/** 8130 -> "2 sa 15 dk", 303 -> "5 dk 3 sn" */
function formatPlayTime(seconds) {
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours} sa ${minutes} dk`;
  return `${minutes} dk ${total % 60} sn`;
}

function statRows(state) {
  const bonus = Math.round((achievementMultiplier(state) - 1) * 100);
  return [
    ["Mevcut gold", formatNumber(state.points)],
    ["Toplam kazanılan", formatNumber(state.totalPoints)],
    ["Saniyede gold", formatNumber(autoRate(state))],
    ["Basış gücü", formatNumber(clickPower(state))],
    ["Toplam basış", formatNumber(state.clicks)],
    ["En iyi kombo", String(state.bestCombo)],
    ["Yakalanan parıltı", String(state.shimmers)],
    ["Alınan geliştirme", formatNumber(totalUpgrades(state))],
    ["Alınan yükseltme", `${state.research.length}/${RESEARCH.length}`],
    ["Başarımlar", `${state.achievements.length}/${ACHIEVEMENTS.length} (+${bonus}%)`],
    ["Oyun süresi", formatPlayTime(state.playTime)],
  ];
}

function createStat([label]) {
  const row = document.createElement("div");
  row.className = "stat";
  row.innerHTML = `<dt>${label}</dt><dd></dd>`;
  return row;
}

function createBoostChip(boost) {
  const chip = document.createElement("div");
  chip.className = "boost";
  chip.innerHTML = `${boost.name} ×${boost.multiplier}<span class="boost-time"></span><span class="boost-bar"></span>`;
  return chip;
}

function upgradeDescription(upgrade, amount) {
  const value = `+${formatNumber(amount)} gold`;
  return upgrade.type === "click" ? `Basış başına ${value}` : `Saniyede ${value}`;
}

/** Seçili seçeneği vurgular ve kayan göstergeyi o seçeneğe taşır. */
function selectSegment(container, index) {
  container.style.setProperty("--index", index);
  [...container.querySelectorAll("button")].forEach((button, i) =>
    button.classList.toggle("active", i === index),
  );
}

/** Animasyonu baştan oynatmak için sınıfı kaldırıp yeniden ekler. */
function replayAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

function createUpgradeCard(upgrade) {
  const li = document.createElement("li");
  li.innerHTML = `
    <button class="shop-item" data-id="${upgrade.id}">
      <span class="shop-name">${upgrade.name}<span class="multiplier-badge" hidden></span></span>
      <span class="shop-owned"></span>
      <span class="shop-desc"></span>
      <span class="shop-cost"></span>
      <span class="shop-milestone">
        <span class="bar"><span class="bar-fill"></span></span>
        <span class="shop-next"></span>
      </span>
    </button>`;
  return li;
}

// Kilitli üreticiyi adı gizli, soluk bir kart olarak gösterir.
function createLockedCard() {
  const li = document.createElement("li");
  li.className = "shop-locked";
  li.innerHTML = `
    <div class="shop-item locked">
      <span class="shop-name">???</span>
      <span class="shop-owned">🔒</span>
      <span class="shop-desc"></span>
      <span class="shop-milestone">
        <span class="bar"><span class="bar-fill"></span></span>
      </span>
    </div>`;
  return li;
}

const SECRET_NAME = "???";
const SECRET_DESC = "Gizli başarım";

function createAchievementRow(achievement) {
  const li = document.createElement("li");
  li.className = "achievement";
  li.dataset.id = achievement.id;
  // Olayla açılanlarda (stat yok) ilerleme çubuğu anlamsız, gösterilmez.
  const bar = achievement.stat ? '<span class="bar"><span class="bar-fill"></span></span>' : "";
  li.innerHTML = `
    <span class="medal">${MEDAL}</span>
    <span class="achievement-body">
      <span class="achievement-name"></span>
      <span class="achievement-desc"></span>
      ${bar}
    </span>`;
  return li;
}

/** Kategori başlıklarıyla gruplanmış başarım listesi. */
function createAchievementGroups() {
  return ACHIEVEMENT_CATEGORIES.flatMap((category) => {
    const header = document.createElement("li");
    header.className = "achievement-group";
    header.textContent = category.name;
    const rows = ACHIEVEMENTS.filter((achievement) => achievement.category === category.id).map(
      createAchievementRow,
    );
    return [header, ...rows];
  });
}

/**
 * Sağ panel, bonus göstergeleri, reklam düğmesi, pencereler ve bildirimler.
 * @param {{
 *   onBuy: (upgrade: object, card: HTMLElement) => void,
 *   onBuyResearch: (research: object) => void,
 *   onBuyAllResearch: () => void,
 *   onAdBoost: () => void,
 *   onSettingsChange: (settings: object) => void,
 *   onReset: () => void,
 * }} handlers
 * @param {object} settings başlangıç ayarları
 */
export function createUi(
  { onBuy, onBuyResearch, onBuyAllResearch, onAdBoost, onSettingsChange, onReset },
  settings,
) {
  const shopList = byId("shop-list");
  const buyModes = byId("buy-modes");
  const tabs = byId("tabs");
  // Sıra, index.html içindeki sekme düğmelerinin sırasıyla aynı olmalı.
  const panels = {
    upgrades: byId("panel-upgrades"),
    research: byId("panel-research"),
    achievements: byId("panel-achievements"),
  };
  const achievementList = byId("achievement-list");
  const achievementCount = byId("achievement-count");
  const achievementBonus = byId("achievement-bonus");
  const popups = byId("popups");
  const toast = byId("toast");
  const boostList = byId("boosts");
  const adButton = byId("ad-boost");
  const adSub = byId("ad-boost-sub");
  const offlineModal = byId("offline-modal");

  let buyMode = BUY_MODES[0];
  let activeTab = "upgrades";
  let boostKey = "";
  let researchKey = "";
  let currentSettings = settings;

  // --- Tek seferlik yükseltmeler ---
  const researchList = byId("research-list");
  const researchEmpty = byId("research-empty");
  const researchCount = byId("research-count");
  const researchBuyAll = byId("research-buy-all");
  const researchBadge = byId("research-badge");

  researchList.addEventListener("click", (event) => {
    const item = event.target.closest(".research-item");
    if (!item) return;
    onBuyResearch(RESEARCH.find((research) => research.id === item.dataset.id));
  });
  researchBuyAll.addEventListener("click", onBuyAllResearch);

  /** Sekme rozeti: şu an paranın yettiği yükseltme sayısı. Her karede, sekmeden bağımsız güncellenir. */
  function renderResearchBadge(state) {
    const affordable = availableResearch(state).filter((research) => state.points >= research.cost).length;
    researchBadge.hidden = affordable === 0;
    setText(researchBadge, String(affordable));
  }

  function renderResearch(state) {
    const available = availableResearch(state);
    // Liste değişince yeniden kur (yeni kartlar animasyonla girer), yoksa sadece alınabilirliği güncelle.
    const key = available.map((research) => research.id).join();
    if (key !== researchKey) {
      researchKey = key;
      researchList.replaceChildren(...available.map(createResearchItem));
    }
    available.forEach((research, index) => {
      researchList.children[index].firstElementChild.disabled = state.points < research.cost;
    });

    researchEmpty.hidden = available.length > 0;
    researchBuyAll.disabled = !available.some((research) => state.points >= research.cost);
    setText(researchCount, `${state.research.length}/${RESEARCH.length}`);
  }

  adButton.addEventListener("click", onAdBoost);

  // --- Ayarlar penceresi ---
  const settingsModal = byId("settings-modal");
  const resetModal = byId("reset-modal");
  const stats = byId("stats");
  const switches = [...settingsModal.querySelectorAll("[data-setting]")];
  const modals = [byId("offline-modal"), settingsModal, resetModal];
  const close = (modal) => (modal.hidden = true);

  switches.forEach((input) => {
    input.checked = currentSettings[input.dataset.setting];
    input.addEventListener("change", () => {
      currentSettings = { ...currentSettings, [input.dataset.setting]: input.checked };
      onSettingsChange(currentSettings);
    });
  });

  // Satırlar bir kez kurulur; değerler pencere açıkken her karede güncellenir.
  stats.replaceChildren(...statRows(createInitialState()).map(createStat));
  byId("settings-open").addEventListener("click", () => (settingsModal.hidden = false));
  byId("settings-close").addEventListener("click", () => close(settingsModal));
  byId("reset-open").addEventListener("click", () => {
    close(settingsModal);
    resetModal.hidden = false;
  });
  byId("reset-cancel").addEventListener("click", () => close(resetModal));
  byId("reset-confirm").addEventListener("click", () => {
    close(resetModal);
    onReset();
  });

  // Arka plana tıklayınca ya da Escape ile pencere kapanır.
  modals.forEach((modal) =>
    modal.addEventListener("click", (event) => event.target === modal && close(modal)),
  );
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") modals.forEach(close);
  });

  function renderStats(state) {
    statRows(state).forEach(([, value], index) => setText(stats.children[index].lastElementChild, value));
  }

  // Kilitli kartlar listenin sonunda; üreticiler fiyat sırasıyla açıldığı için sıra bozulmaz.
  const lockedCards = UPGRADES.map(createLockedCard);
  shopList.replaceChildren(...UPGRADES.map(createUpgradeCard), ...lockedCards);
  achievementList.replaceChildren(...createAchievementGroups());
  const achievementRows = new Map(
    [...achievementList.querySelectorAll(".achievement")].map((row) => [row.dataset.id, row]),
  );
  buyModes.innerHTML =
    '<span class="segmented-indicator"></span>' +
    BUY_MODES.map((mode) => `<button data-mode="${mode}">${buyModeLabel(mode)}</button>`).join("");
  selectSegment(buyModes, 0);

  buyModes.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const index = BUY_MODES.findIndex((mode) => String(mode) === button.dataset.mode);
    buyMode = BUY_MODES[index];
    selectSegment(buyModes, index);
  });

  tabs.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.dataset.tab === activeTab) return;
    activeTab = button.dataset.tab;
    selectSegment(tabs, Object.keys(panels).indexOf(activeTab));
    Object.entries(panels).forEach(([name, panel]) => (panel.hidden = name !== activeTab));
  });

  shopList.addEventListener("click", (event) => {
    const card = event.target.closest(".shop-item");
    if (!card) return;
    onBuy(UPGRADES.find((upgrade) => upgrade.id === card.dataset.id), card);
  });

  function renderUpgrades(state) {
    UPGRADES.forEach((upgrade, index) => {
      const item = shopList.children[index];
      const card = item.firstElementChild;
      const count = ownedCount(state, upgrade);
      const quantity = purchaseQuantity(state, upgrade, buyMode);
      const cost = bulkCost(state, upgrade, quantity);
      const multiplier = milestoneMultiplier(count);
      const next = nextMilestone(count);
      const badge = card.querySelector(".multiplier-badge");

      item.hidden = !isUnlocked(state, upgrade);
      card.disabled = state.points < cost;
      badge.hidden = multiplier === 1;
      setText(badge, `×${multiplier}`);
      setText(card.querySelector(".shop-owned"), String(count));
      setText(card.querySelector(".shop-desc"), upgradeDescription(upgrade, unitAmount(state, upgrade)));
      setText(card.querySelector(".shop-cost"), `×${quantity} · ${formatNumber(cost)} gold`);
      setText(
        card.querySelector(".shop-next"),
        next === null ? "Tüm bonuslar alındı" : `${next} adette ×${MILESTONE_MULTIPLIER}`,
      );
      setWidth(card.querySelector(".bar-fill"), milestoneProgress(count));
    });
    UPGRADES.forEach((upgrade, index) => renderLockedCard(state, upgrade, lockedCards[index]));
  }

  function renderLockedCard(state, upgrade, card) {
    card.hidden = isUnlocked(state, upgrade);
    if (card.hidden) return;
    const threshold = unlockThreshold(upgrade);
    setText(card.querySelector(".shop-desc"), `Toplam ${formatNumber(threshold)} gold kazanınca açılır`);
    setWidth(card.querySelector(".bar-fill"), Math.min(1, state.totalPoints / threshold));
  }

  function renderAchievements(state) {
    ACHIEVEMENTS.forEach((achievement) => {
      const row = achievementRows.get(achievement.id);
      const unlocked = hasAchievement(state, achievement);
      const hidden = achievement.secret && !unlocked;
      row.classList.toggle("unlocked", unlocked);
      setText(row.querySelector(".achievement-name"), hidden ? SECRET_NAME : achievement.name);
      setText(
        row.querySelector(".achievement-desc"),
        hidden ? SECRET_DESC : `${achievement.desc} · +${BONUS_PERCENT}% gold`,
      );
      const fill = row.querySelector(".bar-fill");
      if (fill) setWidth(fill, achievementProgress(state, achievement));
    });
    const bonus = Math.round((achievementMultiplier(state) - 1) * 100);
    const html = `Bonus: <strong>+${bonus}% gold</strong>`;
    if (achievementBonus.innerHTML !== html) achievementBonus.innerHTML = html;
  }

  function renderBoosts(boosts) {
    // Bonus listesi değişince göstergeleri yeniden kur (giriş animasyonu oynar), yoksa sadece süreyi güncelle.
    const key = boosts.map((boost) => boost.id).join();
    if (key !== boostKey) {
      boostKey = key;
      boostList.replaceChildren(...boosts.map(createBoostChip));
    }
    boosts.forEach((boost, index) => {
      const chip = boostList.children[index];
      setText(chip.querySelector(".boost-time"), formatDuration(boost.remaining));
      setWidth(chip.querySelector(".boost-bar"), boost.remaining / boost.duration);
    });
  }

  function renderAdButton(cooldown) {
    adButton.disabled = cooldown > 0;
    setText(
      adSub,
      cooldown > 0 ? `Tekrar ${formatDuration(cooldown)}` : `${AD_BOOST.duration / 60} dk ×${AD_BOOST.multiplier} gold`,
    );
  }

  return {
    getBuyMode: () => buyMode,

    /** Her karede çağrılır; panel dışındaki canlı göstergeler. */
    renderLive(boosts, adCooldown) {
      renderBoosts(boosts);
      renderAdButton(adCooldown);
    },

    /** @param {() => Promise<void>} onDouble "×2" seçilirse çağrılır */
    showOfflineReward(amount, onDouble) {
      byId("offline-amount").textContent = `${formatNumber(amount)} gold`;
      offlineModal.hidden = false;
      const close = () => (offlineModal.hidden = true);
      byId("offline-collect").onclick = close;
      byId("offline-double").onclick = () => {
        close();
        onDouble();
      };
    },

    render(state) {
      setText(achievementCount, `${state.achievements.length}/${ACHIEVEMENTS.length}`);
      renderResearchBadge(state);
      // Yalnızca açık sekmenin içeriği güncellenir.
      const renderTab = { upgrades: renderUpgrades, research: renderResearch, achievements: renderAchievements };
      renderTab[activeTab](state);
      if (!settingsModal.hidden) renderStats(state);
    },

    /** Bir pencere ya da reklam açıkken klavyeyle butona basılmasın. */
    isBlocking: () => modals.some((modal) => !modal.hidden) || !byId("ad-overlay").hidden,

    pulseCard: (card) => replayAnimation(card, "pulse"),

    showAchievement(achievement) {
      const pop = document.createElement("div");
      pop.className = "achievement-pop";
      pop.innerHTML = `
        <span class="medal">${MEDAL}</span>
        <span>
          <span class="pop-title">Başarım açıldı</span>
          <span class="pop-name">${achievement.name}</span>
        </span>
        <span class="pop-bonus">+${BONUS_PERCENT}% gold</span>`;
      pop.addEventListener("animationend", (event) => event.target === pop && pop.remove());
      popups.append(pop);
    },

    showToast(message) {
      toast.textContent = message;
      toast.hidden = false;
      replayAnimation(toast, "toast");
      setTimeout(() => (toast.hidden = true), TOAST_DURATION_MS);
    },
  };
}
