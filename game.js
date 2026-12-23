const SAVE_KEY = "emir_launcher_v1";
const TEA_MAX = 3;
const TEA_INTERVAL_MS = 3 * 60 * 60 * 1000;

const defaultData = {
  tea: 3,
  gems: 10,
  lastTeaTick: Date.now(),
  lastWheelDay: "",
  unlockedBomber: false,
  settings: { sound: true, hints: true },
  story: {
    storyId: "emir",
    chapterFile: "chapter1.json",
    sceneId: "start",
    sanity: 100,
    moral: 0,
    outfit: "assets/outfit_jacket.png"
  }
};

let data = loadData();
let catalog = { stories: [] };
let currentChapter = null;

const el = {
  teaVal: document.getElementById("tea-val"),
  teaTimer: document.getElementById("tea-timer"),
  gemsVal: document.getElementById("gems-val"),
  menuScreen: document.getElementById("menu-screen"),
  gameScreen: document.getElementById("game-screen"),
  storiesList: document.getElementById("stories-list"),
  speaker: document.getElementById("speaker"),
  text: document.getElementById("text"),
  choices: document.getElementById("choices"),
  dialogBox: document.getElementById("dialog-box"),
  nextHint: document.getElementById("next-hint"),
  outfit: document.getElementById("char-outfit"),
  sanityVal: document.getElementById("sanity-val"),
  moralVal: document.getElementById("moral-val"),
  adStatus: document.getElementById("ad-status"),
  wheelResult: document.getElementById("wheel-result"),
  optSound: document.getElementById("opt-sound"),
  optHints: document.getElementById("opt-hints")
};

function loadData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(defaultData);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultData),
      ...parsed,
      settings: { ...defaultData.settings, ...(parsed.settings || {}) },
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
}

function clampSanity(v) {
  return Math.max(0, Math.min(100, v));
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
    card.innerHTML = `
      <div class="story-tag">${story.tag || ""}</div>
      <h3>${story.title}</h3>
      <p>${story.description || ""}</p>
    `;

    if (!story.chapters || story.chapters.length === 0) {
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
    if (data.tea < TEA_MAX && !data.lastTeaTick) data.lastTeaTick = Date.now();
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

function renderScene(sceneId) {
  const scene = currentChapter?.scenes?.[sceneId];
  if (!scene) return;

  data.story.sceneId = sceneId;
  data.story.sanity = clampSanity(data.story.sanity);
  if (scene.outfit) data.story.outfit = scene.outfit;

  el.outfit.src = data.story.outfit;
  el.speaker.textContent = scene.speaker || "";
  el.text.textContent = scene.text || "";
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
        if (choice.outfit) data.story.outfit = choice.outfit;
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
  data.story.outfit = "assets/outfit_jacket.png";
  saveData();
  renderScene(data.story.sceneId);
});

// Магазин
document.getElementById("buy-tea-pack").addEventListener("click", () => {
  if (data.gems < 15) return alert("Не хватает кристаллов.");
  data.gems -= 15;
  data.tea += 3;
  saveData();
  tickTea();
});

document.getElementById("buy-bomber").addEventListener("click", () => {
  if (data.unlockedBomber) return alert("Уже куплено.");
  if (data.gems < 5) return alert("Не хватает кристаллов.");
  data.gems -= 5;
  data.unlockedBomber = true;
  data.story.outfit = "assets/outfit_bomber.png";
  saveData();
  tickTea();
  alert("Бомбер разблокирован.");
});

document.getElementById("buy-sanity").addEventListener("click", () => {
  if (data.gems < 8) return alert("Не хватает кристаллов.");
  data.gems -= 8;
  data.story.sanity = clampSanity(data.story.sanity + 15);
  saveData();
  tickTea();
  el.sanityVal.textContent = data.story.sanity;
});

// Реклама (демо)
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

// Колесо фортуны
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

// Настройки
el.optSound.checked = !!data.settings.sound;
el.optHints.checked = !!data.settings.hints;
el.optSound.addEventListener("change", () => {
  data.settings.sound = el.optSound.checked;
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
  closeModals();
  showScreen("menu");
});

setInterval(tickTea, 1000);
tickTea();
loadCatalog();
