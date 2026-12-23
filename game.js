const state = {
  sanity: 100,
  moral: 0,
  currentScene: "start"
};

const scenes = {
  start: {
    speaker: "Эмир",
    text: "Я открываю глаза. Воздух пахнет пылью и мокрым пеплом. Сколько я пролежала здесь — час? Год?",
    outfit: "assets/outfit_jacket.png",
    next: "first_choice"
  },
  first_choice: {
    speaker: "",
    text: "Вдалеке слышен глухой металлический звон. Вспышка в памяти обжигает виски.",
    choices: [
      {
        label: "Пойти на звук (рискнуть)",
        effect: { sanity: -5, moral: 1 },
        next: "go_sound"
      },
      {
        label: "Осмотреться и переодеться",
        effect: { sanity: 2 },
        outfit: "assets/outfit_bomber.png",
        next: "stay_here"
      }
    ]
  },
  go_sound: {
    speaker: "Эмир",
    text: "Тишина здесь ненастоящая. Как будто кто-то просто поставил мир на паузу и забыл нажать «далее».",
    next: "start"
  },
  stay_here: {
    speaker: "Эмир",
    text: "Так теплее. Нужно понять, что случилось с городом, прежде чем выходить на открытое место.",
    next: "start"
  }
};

const speakerEl = document.getElementById("speaker");
const textEl = document.getElementById("text");
const choicesEl = document.getElementById("choices");
const dialogBox = document.getElementById("dialog-box");
const nextHint = document.getElementById("next-hint");
const outfitEl = document.getElementById("char-outfit");
const sanityVal = document.getElementById("sanity-val");
const moralVal = document.getElementById("moral-val");

function renderScene(id) {
  const scene = scenes[id];
  state.currentScene = id;

  speakerEl.textContent = scene.speaker || "";
  textEl.textContent = scene.text;
  choicesEl.innerHTML = "";

  if (scene.outfit) {
    outfitEl.src = scene.outfit;
  }

  sanityVal.textContent = state.sanity;
  moralVal.textContent = state.moral;

  if (scene.choices) {
    nextHint.style.visibility = "hidden";
    scene.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.textContent = choice.label;
      btn.onclick = (e) => {
        e.stopPropagation();
        if (choice.effect) {
          state.sanity += choice.effect.sanity || 0;
          state.moral += choice.effect.moral || 0;
        }
        if (choice.outfit) {
          outfitEl.src = choice.outfit;
        }
        renderScene(choice.next);
      };
      choicesEl.appendChild(btn);
    });
  } else {
    nextHint.style.visibility = "visible";
  }
}

dialogBox.addEventListener("click", () => {
  const scene = scenes[state.currentScene];
  if (!scene.choices && scene.next) {
    renderScene(scene.next);
  }
});

renderScene("start");
