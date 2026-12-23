const SAVE_KEY = "emir_launcher_v2";
const TEA_MAX = 3;
const TEA_INTERVAL_MS = 3 * 60 * 60 * 1000;

// Единый каталог слоёв: бесплатные и платные вещи для гардероба и магазина
const WARDROBE_CATALOG = {
  outfit: [
    { id: "jacket", label: "Кожанка", src: "assets/outfit_jacket.png", price: 0 },
    { id: "bomber", label: "Бомбер с мехом", src: "assets/outfit_bomber.png", price: 5 },
    { id: "crimson", label: "Алый плащ", src: "assets/outfit_crimson.png", price: 18 }
  ],
  hair: [
    { id: "long", label: "Длинные", src: "assets/hair_long.png", price: 0 },
    { id: "bob", label: "Каре", src: "assets/hair_bob.png", price: 8 }
  ],
  face: [
    { id: "neutral", label: "Спокойствие", src: "assets/face_neutral.png", price: 0 },
    { id: "shock", label: "Тревога", src: "assets/face_shock.png", price: 0 },
    { id: "cold", label: "Холод", src: "assets/face_cold.png", price: 6 }
  ],
  jewelry: [
    { id: "none", label: "Без украшений", src: "assets/jewelry_none.png", price: 0 },
    { id: "pearls", label: "Жемчуг и золото", src: "assets/jewelry_pearls.png", price: 10 }
  ],
  accessory: [
    { id: "none", label: "Ничего", src: "assets/acc_none.png", price: 0 },
    { id: "mask", label: "Респиратор", src: "assets/acc_mask.png", price: 7 }
  ]
};

const SLOT_LABELS = {
  outfit: "Одежда",
  hair: "Волосы",
  face: "Лицо",
  jewelry: "Украшения",
  accessory: "Аксессуары"
};

const defaultData = {
  tea: 3,
  gems: 10,
  lastTeaTick: Date.now(),
  lastWheelDay: "",
  owned: {
    outfit: ["jacket"],
    hair: ["long"],
    face: ["neutral", "shock"],
    jewelry: ["none"],
    accessory: ["none"]
  },
  equipped: {
    outfit: "assets/outfit_jacket.png",
    hair: "assets/hair_long.png",
    face: "assets/face_neutral.png",
    jewelry: "assets/jewelry_none.png",
    accessory: "assets/acc_none.png"
  },
  settings: { sound: true, fastText: false, hints: true },
  account: { provider: null, userLabel: null, updatedAt: null },
  story: {
    storyId: "emir",
    chapterFile: "chapter1.json",
    sceneId: "start",
    sanity: 100,
    moral: 0,
    bg: ""
  }
};

let data = loadData();
let catalog = { stories: [] };
let currentChapter = null;
let activeWardrobeSlot = "outfit";
let typewriterTimer = null;
let fullSceneText = "";
let bgmAudio = null;

const el = {
  teaVal: document.getElementById("tea-val"),
  teaTimer: document.getElementById("tea-timer"),
  gemsVal: document.getElementById("gems-val"),
  menuScreen: document.getElementById("menu-screen"),
  gameScreen: document.getElementById("game-screen"),
  storiesList: document.getElementById("stories-list"),
  bg: document.getElementById("bg"),
  speaker: document.getElementById("speaker"),
  text: document.getElementById("text"),
  choices: document.getElementById("choices"),
  dialogBox: document.getElementById("dialog-box"),
  nextHint: document.getElementById("next-hint"),
  layers: {
    base: document.getElementById("char-base"),
    face: document.getElementById("char-face"),
    hair: document.getElementById("char-hair"),
    outfit: document.getElementById("char-outfit"),
    jewelry: document.getElementById("char-jewelry"),
    accessory: document.getElementById("char-accessory")
  },
  sanityVal: document.getElementById("sanity-val"),
  moralVal: document.getElementById("moral-val"),
  wardrobeTabs: document.getElementById("wardrobe-tabs"),
  wardrobeItems: document.getElementById("wardrobe-items"),
  shopList: document.getElementById("shop-list"),
  authStatus: document.getElementById("auth-status"),
  adStatus: document.getElementById("ad-status"),
  wheelResult: document.getElementById("wheel-result"),
  optSound: document.getElementById("opt-sound"),
  optFastText: document.getElementById("opt-fast-text"),
  optHints: document.getElementById("opt-hints"),
  btnMute: document.getElementById("btn-mute")
};

function loadData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(defaultData);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultData),
      ...parsed,
      owned: { ...defaultData.owned, ...(parsed.owned || {}) },
      equipped: { ...defaultData.equipped, ...(parsed.equipped || {}) },
      settings: { ...defaultData.settings, ...(parsed.settings || {}) },
      account: { ...defaultData.account, ...(parsed.account || {}) },
      story: { ...defaultData.story, ...(parsed.story || {}) }
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {}
  renderAccountUI();
}

function clampSanity(v) {
  return Math.max(0, Math.min(100, v));
}

function applyLayers() {
  el.layers.base.src = "assets/base.png";
  el.layers.face.src = data.equipped.face;
  el.layers.hair.src = data.equipped.hair;
  el.layers.outfit.src = data.equipped.outfit;
  el.layers.jewelry.src = data.equipped.jewelry;
  el.layers.accessory.src = data.equipped.accessory;
  if (data.story.bg) {
    el.bg.style.backgroundImage = `url("${data.story.bg}")`;
  }
}

function playMusic(src) {
  if (!data.settings.sound || !src) return;
  if (!bgmAudio) {
    bgmAudio = new Audio();
    bgmAudio.loop = true;
    bgmAudio.volume = 0.35;
  }
  if (bgmAudio.getAttribute("data-src") !== src) {
    bgmAudio.setAttribute("data-src", src);
    bgmAudio.src = src;
    bgmAudio.play().catch(() => {});
  }
}

function tickTea() {
  const now = Date.now();
  if (data.tea < TEA_MAX) {
    const elapsed = now - (data.lastTeaTick || now);
    const gained = Math.floor(elapsed / TEA_INTERVAL_MS);
    if (gained > 0) {
      data.tea = Math.min(TEA_MAX, data.tea + gained);
      data.lastTeaTick = now - (elapsed % TEA_INTERVAL_MS);
      saveData();
    }
    const left = Math.max(0, TEA_INTERVAL_MS - (now - data.lastTeaTick));
    const mins = Math.floor(left / 60000);
    const secs = Math.floor((left % 60000) / 1000);
    el.teaTimer.textContent = ` ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  } else {
    data.lastTeaTick = now;
    el.teaTimer.textContent = "";
  }
  el.teaVal.textContent = data.tea;
  el.gemsVal.textContent = data.gems;
}

function showScreen(name) {
  el.menuScreen.classList.toggle("active", name === "menu");
  el.gameScreen.classList.toggle("active", name === "game");
}

function openModal(id) {
  if (id === "wardrobe") renderWardrobe();
  if (id === "shop") renderShop();
  if (id === "account") renderAccountUI();
  document.getElementById(`modal-${id}`)?.classList.remove("hidden");
}

function closeModals() {
  document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
}

document.querySelectorAll("[data-open]").forEach((btn) => {
  btn.addEventListener("click", () => openModal(btn.dataset.open));
});
document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", closeModals);
});

// Гардероб
function renderWardrobe() {
  el.wardrobeTabs.innerHTML = "";
  Object.keys(SLOT_LABELS).forEach((slot) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn" + (slot === activeWardrobeSlot ? " active" : "");
    btn.textContent = SLOT_LABELS[slot];
    btn.onclick = () => {
      activeWardrobeSlot = slot;
      renderWardrobe();
    };
    el.wardrobeTabs.appendChild(btn);
  });

  el.wardrobeItems.innerHTML = "";
  (WARDROBE_CATALOG[activeWardrobeSlot] || []).forEach((item) => {
    const owned = (data.owned[activeWardrobeSlot] || []).includes(item.id);
    const equipped = data.equipped[activeWardrobeSlot] === item.src;

    const card = document.createElement("div");
    card.className = "wardrobe-card" + (equipped ? " equipped" : "");
    card.innerHTML = `<strong>${item.label}</strong><span class="muted">${owned ? "В шкафу" : `${item.price} ✦`}</span>`;

    const action = document.createElement("button");
    action.type = "button";
    if (equipped) {
      action.textContent = "Надето";
    } else if (owned) {
      action.textContent = "Надеть";
      action.onclick = () => {
        data.equipped[activeWardrobeSlot] = item.src;
        applyLayers();
        saveData();
        renderWardrobe();
      };
    } else {
      action.textContent = `Купить (${item.price} ✦)`;
      action.onclick = () => {
        if (data.gems < item.price) return alert("Не хватает кристаллов.");
        data.gems -= item.price;
        data.owned[activeWardrobeSlot].push(item.id);
        data.equipped[activeWardrobeSlot] = item.src;
        applyLayers();
        saveData();
        tickTea();
        renderWardrobe();
      };
    }
    card.appendChild(action);
    el.wardrobeItems.appendChild(card);
  });
}

// Магазин (чай + платные вещи из гардероба)
function renderShop() {
  el.shopList.innerHTML = "";

  const teaRow = document.createElement("div");
  teaRow.className = "shop-item";
  teaRow.innerHTML = `<div><strong>Набор чая (+3 🍵)</strong><p>Хватит на пару новых глав.</p></div>`;
  const teaBtn = document.createElement("button");
  teaBtn.textContent = "За 15 ✦";
  teaBtn.onclick = () => {
    if (data.gems < 15) return alert("Не хватает кристаллов.");
    data.gems -= 15;
    data.tea += 3;
    saveData();
    tickTea();
  };
  teaRow.appendChild(teaBtn);
  el.shopList.appendChild(teaRow);

  Object.entries(WARDROBE_CATALOG).forEach(([slot, items]) => {
    items.filter((i) => i.price > 0).forEach((item) => {
      const owned = (data.owned[slot] || []).includes(item.id);
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = `<div><strong>${SLOT_LABELS[slot]}: ${item.label}</strong><p>${owned ? "Уже куплено" : "Откроется в гардеробе"}</p></div>`;
      const btn = document.createElement("button");
      btn.textContent = owned ? "Куплено" : `За ${item.price} ✦`;
      btn.disabled = owned;
      btn.onclick = () => {
        if (data.gems < item.price) return alert("Не хватает кристаллов.");
        data.gems -= item.price;
        data.owned[slot].push(item.id);
        saveData();
        tickTea();
        renderShop();
      };
      row.appendChild(btn);
      el.shopList.appendChild(row);
    });
  });
}

// Аккаунт (заглушка под будущий OAuth/облако)
function renderAccountUI() {
  if (!el.authStatus) return;
  if (data.account?.provider) {
    el.authStatus.textContent = `Вошли через ${data.account.provider} (${data.account.userLabel || "профиль"}). Синхронизация: ${data.account.updatedAt || "недавно"}.`;
  } else {
    el.authStatus.textContent = "Статус: локальный профиль (подключите Supabase/Firebase для реального входа).";
  }
}

document.getElementById("btn-login-google").addEventListener("click", () => {
  data.account = { provider: "Google", userLabel: "local_demo", updatedAt: new Date().toLocaleTimeString() };
  saveData();
});
document.getElementById("btn-login-apple").addEventListener("click", () => {
  data.account = { provider: "Apple", userLabel: "local_demo", updatedAt: new Date().toLocaleTimeString() };
  saveData();
});
document.getElementById("btn-sync-cloud").addEventListener("click", () => {
  if (!data.account?.provider) return alert("Сначала выберите Google или Apple.");
  data.account.updatedAt = new Date().toLocaleTimeString();
  saveData();
  alert("Локальный слепок сохранён. Для реальной синхронизации между устройствами подключите API облака.");
});
document.getElementById("btn-logout").addEventListener("click", () => {
  data.account = { provider: null, userLabel: null, updatedAt: null };
  saveData();
});

// Каталог и сцены
async function loadCatalog() {
  try {
    const res = await fetch("chapters.json", { cache: "no-store" });
    catalog = await res.json();
  } catch {
    catalog = {
      stories: [
        {
          id: "emir",
          title: "Эмир",
          tag: "Постапокалипсис",
          description: "Глава 1. Пепел",
          chapters: [{ id: "ch1", title: "Глава 1. Пепел", file: "chapter1.json", teaCost: 1 }]
        }
      ]
    };
  }
  renderCatalog();
}

function renderCatalog() {
  el.storiesList.innerHTML = "";
  catalog.stories.forEach((story) => {
    const card = document.createElement("div");
    card.className = "story-card";
    card.innerHTML = `<div class="story-tag">${story.tag || ""}</div><h3>${story.title}</h3><p>${story.description || ""}</p>`;
    if (!story.chapters?.length) {
      const soon = document.createElement("div");
      soon.className = "muted";
      soon.textContent = "Главы готовятся";
      card.appendChild(soon);
    } else {
      story.chapters.forEach((ch) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chapter-btn";
        b.textContent = `${ch.title} — ${ch.teaCost || 0} 🍵`;
        b.onclick = () => startChapter(story.id, ch.file, ch.teaCost || 0);
        card.appendChild(b);
      });
    }
    el.storiesList.appendChild(card);
  });
}

async function startChapter(storyId, file, teaCost = 0, resumeScene = null) {
  if (!resumeScene && teaCost > 0) {
    if (data.tea < teaCost) {
      openModal("ads");
      el.adStatus.textContent = "Не хватает чая — посмотри ролик или зайди в магазин.";
      return;
    }
    data.tea -= teaCost;
    saveData();
    tickTea();
  }

  try {
    const res = await fetch(file, { cache: "no-store" });
    currentChapter = await res.json();
    data.story.storyId = storyId;
    data.story.chapterFile = file;
    saveData();
    showScreen("game");
    const target = resumeScene && currentChapter.scenes?.[resumeScene]
      ? resumeScene
      : (currentChapter.start || "start");
    renderScene(target);
  } catch {
    alert("Не удалось загрузить файл главы: " + file);
  }
}

function typeText(content) {
  clearInterval(typewriterTimer);
  fullSceneText = content || "";
  if (data.settings.fastText) {
    el.text.textContent = fullSceneText;
    return;
  }
  el.text.textContent = "";
  let i = 0;
  typewriterTimer = setInterval(() => {
    el.text.textContent += fullSceneText[i] || "";
    i += 1;
    if (i >= fullSceneText.length) clearInterval(typewriterTimer);
  }, 22);
}

function renderScene(sceneId) {
  const scene = currentChapter?.scenes?.[sceneId];
  if (!scene) return;

  data.story.sceneId = sceneId;
  data.story.sanity = clampSanity(data.story.sanity);

  if (scene.bg) data.story.bg = scene.bg;
  ["outfit", "hair", "face", "jewelry", "accessory"].forEach((slot) => {
    if (scene[slot]) data.equipped[slot] = scene[slot];
  });

  if (scene.glitch) {
    el.bg.classList.add("glitch");
    setTimeout(() => el.bg.classList.remove("glitch"), 700);
  }
  if (scene.music) playMusic(scene.music);

  applyLayers();
  el.speaker.textContent = scene.speaker || "";
  typeText(scene.text || "");
  el.sanityVal.textContent = data.story.sanity;
  el.moralVal.textContent = data.story.moral;
  el.choices.innerHTML = "";

  if (scene.choices?.length) {
    el.nextHint.style.visibility = "hidden";
    scene.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      const hint = data.settings.hints && choice.effect
        ? ` (${choice.effect.sanity ? `${choice.effect.sanity > 0 ? "+" : ""}${choice.effect.sanity} рассудок` : ""}${choice.effect.moral ? `, ${choice.effect.moral > 0 ? "+" : ""}${choice.effect.moral} мораль` : ""})`
        : "";
      btn.textContent = choice.label + hint;
      btn.onclick = (e) => {
        e.stopPropagation();
        if (choice.effect) {
          data.story.sanity = clampSanity(data.story.sanity + (choice.effect.sanity || 0));
          data.story.moral += choice.effect.moral || 0;
        }
        ["outfit", "hair", "face", "jewelry", "accessory"].forEach((slot) => {
          if (choice[slot]) data.equipped[slot] = choice[slot];
        });
        saveData();
        renderScene(choice.next);
      };
      el.choices.appendChild(btn);
    });
  } else {
    el.nextHint.style.visibility = "visible";
  }

  saveData();
}

el.dialogBox.addEventListener("click", () => {
  if (el.text.textContent.length < fullSceneText.length) {
    clearInterval(typewriterTimer);
    el.text.textContent = fullSceneText;
    return;
  }
  const scene = currentChapter?.scenes?.[data.story.sceneId];
  if (scene && (!scene.choices || !scene.choices.length) && scene.next) {
    renderScene(scene.next);
  }
});

document.getElementById("btn-continue").addEventListener("click", () => {
  startChapter(data.story.storyId, data.story.chapterFile, 0, data.story.sceneId);
});
document.getElementById("btn-back-menu").addEventListener("click", () => showScreen("menu"));
document.getElementById("btn-reset-save").addEventListener("click", () => {
  data.story.sceneId = currentChapter?.start || "start";
  data.story.sanity = 100;
  data.story.moral = 0;
  saveData();
  renderScene(data.story.sceneId);
});

// Реклама и колесо
let adRunning = false;
document.getElementById("btn-watch-ad").addEventListener("click", () => {
  if (adRunning) return;
  adRunning = true;
  let left = 5;
  el.adStatus.textContent = `Идёт ролик... ${left} сек`;
  const timer = setInterval(() => {
    left -= 1;
    if (left > 0) {
      el.adStatus.textContent = `Идёт ролик... ${left} сек`;
    } else {
      clearInterval(timer);
      adRunning = false;
      data.tea += 1;
      data.gems += 3;
      saveData();
      tickTea();
      el.adStatus.textContent = "Награда начислена: +1 🍵 и +3 ✦";
    }
  }, 1000);
});

document.getElementById("btn-spin-wheel").addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  const isFree = data.lastWheelDay !== today;
  if (!isFree) {
    if (data.gems < 5) return alert("Сегодня бесплатный прокрут уже был, нужно 5 ✦.");
    data.gems -= 5;
  } else {
    data.lastWheelDay = today;
  }
  const prizes = [
    { label: "+1 🍵", tea: 1, gems: 0 },
    { label: "+5 ✦", tea: 0, gems: 5 },
    { label: "+15 ✦", tea: 0, gems: 15 },
    { label: "+2 🍵", tea: 2, gems: 0 }
  ];
  const pick = prizes[Math.floor(Math.random() * prizes.length)];
  data.tea += pick.tea;
  data.gems += pick.gems;
  saveData();
  tickTea();
  el.wheelResult.textContent = `Выпало: ${pick.label}!`;
});

// Настройки и звук
el.optSound.checked = !!data.settings.sound;
el.optFastText.checked = !!data.settings.fastText;
el.optHints.checked = !!data.settings.hints;
el.btnMute.textContent = data.settings.sound ? "🔊" : "🔇";

function syncSoundState() {
  el.btnMute.textContent = data.settings.sound ? "🔊" : "🔇";
  if (bgmAudio) {
    if (data.settings.sound) bgmAudio.play().catch(() => {});
    else bgmAudio.pause();
  }
}

el.optSound.addEventListener("change", () => {
  data.settings.sound = el.optSound.checked;
  saveData();
  syncSoundState();
});
el.btnMute.addEventListener("click", () => {
  data.settings.sound = !data.settings.sound;
  el.optSound.checked = data.settings.sound;
  saveData();
  syncSoundState();
});
el.optFastText.addEventListener("change", () => {
  data.settings.fastText = el.optFastText.checked;
  saveData();
});
el.optHints.addEventListener("change", () => {
  data.settings.hints = el.optHints.checked;
  saveData();
});
document.getElementById("btn-wipe-all").addEventListener("click", () => {
  localStorage.removeItem(SAVE_KEY);
  data = structuredClone(defaultData);
  saveData();
  tickTea();
  applyLayers();
  closeModals();
  showScreen("menu");
});

setInterval(tickTea, 1000);
tickTea();
applyLayers();
renderAccountUI();
loadCatalog();
