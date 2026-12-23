const SAVE_KEY = "emir_vn_save_v1";

const state = {
  sanity: 100,
  moral: 0,
  chapter: null,
  currentScene: "start",
  outfit: "assets/outfit_jacket.png"
};

const speakerEl = document.getElementById("speaker");
const textEl = document.getElementById("text");
const choicesEl = document.getElementById("choices");
const dialogBox = document.getElementById("dialog-box");
const nextHint = document.getElementById("next-hint");
const outfitEl = document.getElementById("char-outfit");
const sanityVal = document.getElementById("sanity-val");
const moralVal = document.getElementById("moral-val");
const statsEl = document.getElementById("stats");

// Кнопка «Сброс» вверху рядом со статами (создаётся автоматически)
const resetBtn = document.createElement("button");
resetBtn.type = "button";
resetBtn.textContent = "Сброс";
resetBtn.style.cssText = [
  "background: rgba(255,255,255,0.08)",
  "border: 1px solid rgba(255,255,255,0.22)",
  "color: #f2f2f2",
  "border-radius: 8px",
  "padding: 2px 8px",
  "font-size: 11px",
  "cursor: pointer"
].join(";");
if (statsEl) {
  statsEl.appendChild(resetBtn);
}

function clampSanity(value) {
  return Math.max(0, Math.min(100, value));
}

function saveProgress() {
  const payload = {
    sanity: state.sanity,
    moral: state.moral,
    currentScene: state.currentScene,
    outfit: state.outfit
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function resetProgress() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
  state.sanity = 100;
  state.moral = 0;
  state.outfit = "assets/outfit_jacket.png";
  const startId = state.chapter?.start || "start";
  renderScene(startId);
}

resetBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  resetProgress();
});

function setOutfit(src) {
  if (!src) return;
  state.outfit = src;
  if (outfitEl) {
    outfitEl.src = src;
  }
}

function renderScene(id) {
  const scene = state.chapter?.scenes?.[id];
  if (!scene) return;

  state.sanity = clampSanity(state.sanity);
  state.currentScene = id;

  if (scene.outfit) {
    setOutfit(scene.outfit);
  } else if (outfitEl && state.outfit) {
    outfitEl.src = state.outfit;
  }

  speakerEl.textContent = scene.speaker || "";
  textEl.textContent = scene.text || "";
  choicesEl.innerHTML = "";

  sanityVal.textContent = state.sanity;
  moralVal.textContent = state.moral;

  if (scene.choices && scene.choices.length > 0) {
    nextHint.style.visibility = "hidden";
    scene.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.textContent = choice.label;
      btn.onclick = (e) => {
        e.stopPropagation();
        if (choice.effect) {
          state.sanity = clampSanity(state.sanity + (choice.effect.sanity || 0));
          state.moral += choice.effect.moral || 0;
        }
        if (choice.outfit) {
          setOutfit(choice.outfit);
        }
        renderScene(choice.next);
      };
      choicesEl.appendChild(btn);
    });
  } else {
    nextHint.style.visibility = "visible";
  }

  saveProgress();
}

dialogBox.addEventListener("click", () => {
  const scene = state.chapter?.scenes?.[state.currentScene];
  if (scene && (!scene.choices || scene.choices.length === 0) && scene.next) {
    renderScene(scene.next);
  }
});

async function loadChapter(path) {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error("Не удалось загрузить главу");
    state.chapter = await res.json();

    if (state.chapter.title) {
      document.title = state.chapter.title;
    }

    const saved = loadProgress();
    if (saved) {
      if (typeof saved.sanity === "number") {
        state.sanity = clampSanity(saved.sanity);
      }
      if (typeof saved.moral === "number") {
        state.moral = saved.moral;
      }
      if (saved.outfit) {
        setOutfit(saved.outfit);
      }
    }

    const startId =
      saved?.currentScene && state.chapter.scenes?.[saved.currentScene]
        ? saved.currentScene
        : (state.chapter.start || "start");

    renderScene(startId);
  } catch (err) {
    speakerEl.textContent = "Ошибка";
    textEl.textContent = "Проверь файл chapter1.json (кавычки, запятые и путь).";
  }
}

loadChapter("chapter1.json");
