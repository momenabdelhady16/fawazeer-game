import * as game from "./game/game.js";

const root = document.getElementById("root");
const announcer = document.getElementById("sr-announcer");
const brandLink = document.querySelector("a.brand");
const exitDialog = document.getElementById("exit-dialog");

let isAdvancing = false;
let advanceTimerId = null;

function clearAdvanceTimer() {
  if (advanceTimerId !== null) {
    window.clearTimeout(advanceTimerId);
    advanceTimerId = null;
  }
  isAdvancing = false;
}

function render(
  html,
  { focus = true, announce = "", resetScroll = true } = {}
) {
  clearAdvanceTimer();
  root.innerHTML = html;

  if (resetScroll) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (focus) {
    root.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
  }

  if (announcer && announce) {
    announcer.textContent = "";
    window.requestAnimationFrame(() => {
      announcer.textContent = announce;
    });
  }

  const turn2Panel = root.querySelector(
    '[data-phase="welcome"][data-turn="p2"]'
  );
  if (turn2Panel) {
    const startBtn = turn2Panel.querySelector('[data-action="start-turn"]');
    if (startBtn) {
      startBtn.disabled = true;
      window.setTimeout(() => {
        if (startBtn.isConnected) {
          startBtn.disabled = false;
        }
      }, 500);
    }
  }
}

function clearFormErrors(form) {
  form.querySelectorAll("[aria-invalid]").forEach((el) => {
    el.removeAttribute("aria-invalid");
  });
  const errorBox = form.querySelector(".form-error");
  if (errorBox) {
    errorBox.textContent = "";
    errorBox.hidden = true;
  }
}

function showFormError(form, message, invalidElements, focusTarget) {
  const errorBox = form.querySelector(".form-error");
  if (errorBox) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }
  invalidElements.forEach((el) => {
    el?.setAttribute("aria-invalid", "true");
  });
  focusTarget?.focus();
}

// Initial boot
render(game.homePage(), { focus: false });

// ---------- Form Submit: Inline Setup Validation ----------
root.addEventListener("submit", (e) => {
  const form = e.target.closest("#start-form");
  if (!form) return;
  e.preventDefault();

  clearFormErrors(form);

  const data = Object.fromEntries(new FormData(form));
  const playerOne = String(data.playerOne ?? "").trim();
  const playerTwo = String(data.playerTwo ?? "").trim();
  const { category, difficulty } = data;

  const inputOne = form.elements.namedItem("playerOne");
  const inputTwo = form.elements.namedItem("playerTwo");
  const categoryFieldset = form.querySelector('fieldset[data-field="category"]');
  const difficultyFieldset = form.querySelector(
    'fieldset[data-field="difficulty"]'
  );

  if (!playerOne || !playerTwo) {
    const missing = [];
    if (!playerOne) missing.push(inputOne);
    if (!playerTwo) missing.push(inputTwo);
    showFormError(
      form,
      "اكتبوا اسم اللاعبين الاتنين عشان نبدأ",
      missing,
      missing[0]
    );
    return;
  }

  if (playerOne.toLowerCase() === playerTwo.toLowerCase()) {
    showFormError(
      form,
      "الاسمين زي بعض — اختاروا اسمين مختلفين",
      [inputTwo],
      inputTwo
    );
    return;
  }

  if (!category) {
    const firstCategoryInput =
      categoryFieldset?.querySelector('input[name="category"]') ??
      categoryFieldset;
    showFormError(
      form,
      "اختار موضوع للتحدي من الكروت اللي فوق",
      [categoryFieldset],
      firstCategoryInput
    );
    return;
  }

  if (!difficulty) {
    const firstDifficultyInput =
      difficultyFieldset?.querySelector('input[name="difficulty"]') ??
      difficultyFieldset;
    showFormError(
      form,
      "اختار مستوى الصعوبة",
      [difficultyFieldset],
      firstDifficultyInput
    );
    return;
  }

  render(game.start({ playerOne, playerTwo, category, difficulty }), {
    announce: game.getScreenAnnouncement(),
  });
});

// ---------- Reactive Validation Cleanup ----------
function handleSetupFieldEdit(e) {
  const form = e.target.closest("#start-form");
  if (!form) return;

  if (e.target.matches('input[type="text"]')) {
    form
      .querySelectorAll('input[type="text"][aria-invalid="true"]')
      .forEach((el) => el.removeAttribute("aria-invalid"));
  } else if (e.target.matches('input[type="radio"]')) {
    e.target.closest("fieldset.picker-group")?.removeAttribute("aria-invalid");
  }

  if (!form.querySelector('[aria-invalid="true"]')) {
    const errorBox = form.querySelector(".form-error");
    if (errorBox) {
      errorBox.textContent = "";
      errorBox.hidden = true;
    }
  }
}

root.addEventListener("input", handleSetupFieldEdit);
root.addEventListener("change", handleSetupFieldEdit);

// ---------- Delegated Action Buttons ----------
root.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.disabled) return;

  const action = btn.dataset.action;

  if (action === "answer") {
    if (isAdvancing) return;
    const index = Number(btn.dataset.index);
    if (Number.isNaN(index)) return;

    isAdvancing = true;
    btn.classList.add("is-selected");
    root.querySelectorAll(".answer").forEach((optionBtn) => {
      optionBtn.disabled = true;
    });

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const delay = reducedMotion ? 0 : 220;

    if (delay === 0) {
      render(game.answer(index), {
        announce: game.getScreenAnnouncement(),
      });
    } else {
      advanceTimerId = window.setTimeout(() => {
        render(game.answer(index), {
          announce: game.getScreenAnnouncement(),
        });
      }, delay);
    }
    return;
  }

  switch (action) {
    case "resume-match":
      render(game.resumeSaved(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "discard-match":
      render(game.discardSaved(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "start-turn":
      render(game.startTurn(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "reroll-dare":
      render(game.rerollDare(), {
        focus: false,
        resetScroll: false,
        announce: "تم اختيار عقوبة جديدة",
      });
      root
        .querySelector('[data-action="reroll-dare"]')
        ?.focus({ preventScroll: true });
      break;

    case "rematch-same":
      render(game.rematchSamePlayers(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "rematch-new":
      render(game.rematchNewPlayers(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "exit-game":
      render(game.exitGame(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "go-home":
      render(game.goHome(), {
        announce: game.getScreenAnnouncement(),
      });
      break;
  }
});

// ---------- Header Brand Link & Exit Confirmation Dialog ----------
brandLink?.addEventListener("click", (e) => {
  if (game.isMatchActive()) {
    e.preventDefault();
    if (exitDialog && typeof exitDialog.showModal === "function") {
      exitDialog.showModal();
    }
    return;
  }

  e.preventDefault();
  render(game.goHome(), {
    announce: game.getScreenAnnouncement(),
  });
});

exitDialog?.addEventListener("click", (e) => {
  const actionBtn = e.target.closest("[data-dialog-action]");
  if (actionBtn) {
    const dialogAction = actionBtn.dataset.dialogAction;
    exitDialog.close();

    if (dialogAction === "confirm") {
      game.discardSaved();
      render(game.homePage({ hasSavedMatch: false }), {
        announce: game.getScreenAnnouncement(),
      });
    }
    return;
  }

  if (e.target === exitDialog) {
    exitDialog.close();
  }
});
