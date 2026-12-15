import * as game from "./game/game.js";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_ORDINALS,
  playerRowTemplate,
} from "./game/templates.js";

const root = document.getElementById("root");
const announcer = document.getElementById("sr-announcer");
const brandLink = document.querySelector("a.brand");
const exitDialog = document.getElementById("exit-dialog");

let isAdvancing = false;
let advanceTimerId = null;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clearAdvanceTimer() {
  if (advanceTimerId !== null) {
    window.clearTimeout(advanceTimerId);
    advanceTimerId = null;
  }
  isAdvancing = false;
}

function announceText(message) {
  if (!announcer || !message) return;
  announcer.textContent = "";
  window.requestAnimationFrame(() => {
    announcer.textContent = message;
  });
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

  const activePill = root.querySelector(".turn-pill.is-active");
  if (activePill && typeof activePill.scrollIntoView === "function") {
    activePill.scrollIntoView({
      behavior: prefersReducedMotion() ? "instant" : "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }

  if (focus) {
    root.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
  }

  if (announce) {
    announceText(announce);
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

function syncPlayerRows(form) {
  const rows = Array.from(form.querySelectorAll(".player-row"));
  const count = rows.length;

  rows.forEach((row, idx) => {
    const ordinal = PLAYER_ORDINALS[idx] ?? `#${idx + 1}`;
    const inputId = `player-input-${idx + 1}`;

    row.dataset.playerColor = String(idx % MAX_PLAYERS);

    const label = row.querySelector("label.player-name");
    if (label) {
      label.setAttribute("for", inputId);
      const textSpan = label.querySelector("span:last-child");
      if (textSpan) textSpan.textContent = `اللاعب ${ordinal}`;
    }

    const input = row.querySelector('input[name="player"]');
    if (input) {
      input.id = inputId;
      input.placeholder = `اكتب اسم اللاعب ${ordinal}`;
    }

    const existingRemove = row.querySelector('[data-action="remove-player"]');
    if (idx < MIN_PLAYERS) {
      existingRemove?.remove();
    } else if (existingRemove) {
      existingRemove.setAttribute("aria-label", `حذف اللاعب ${ordinal}`);
    }
  });

  const counter = form.querySelector(".players-count");
  if (counter) {
    counter.textContent = `${count} / ${MAX_PLAYERS}`;
  }

  const addBtn = form.querySelector('[data-action="add-player"]');
  if (addBtn) {
    addBtn.disabled = count >= MAX_PLAYERS;
  }
}

function handleAddPlayer(form) {
  const grid = form.querySelector(".players-grid");
  if (!grid) return;

  const currentCount = grid.querySelectorAll(".player-row").length;
  if (currentCount >= MAX_PLAYERS) return;

  grid.insertAdjacentHTML("beforeend", playerRowTemplate(currentCount, ""));
  syncPlayerRows(form);

  const inputs = grid.querySelectorAll('input[name="player"]');
  const newestInput = inputs[inputs.length - 1];
  newestInput?.focus();
  announceText(`تمت إضافة اللاعب ${PLAYER_ORDINALS[currentCount] ?? currentCount + 1}`);
}

function handleRemovePlayer(form, removeBtn) {
  const grid = form.querySelector(".players-grid");
  if (!grid) return;

  const rows = Array.from(grid.querySelectorAll(".player-row"));
  if (rows.length <= MIN_PLAYERS) return;

  const targetRow = removeBtn.closest(".player-row");
  if (!targetRow) return;

  const removedIdx = rows.indexOf(targetRow);
  targetRow.remove();
  clearFormErrors(form);
  syncPlayerRows(form);

  const remainingInputs = grid.querySelectorAll('input[name="player"]');
  const focusIdx = Math.min(removedIdx, remainingInputs.length - 1);
  remainingInputs[focusIdx]?.focus();
  announceText(`تم حذف اللاعب، العدد الحالي ${remainingInputs.length} لاعبين`);
}

// Initial boot
render(game.homePage(), { focus: false });

// ---------- Form Submit: Inline Multi-Player Validation ----------
root.addEventListener("submit", (e) => {
  const form = e.target.closest("#start-form");
  if (!form) return;
  e.preventDefault();

  clearFormErrors(form);

  const playerInputs = Array.from(form.querySelectorAll('input[name="player"]'));
  const names = playerInputs.map((input) => input.value.trim());

  if (playerInputs.length < MIN_PLAYERS || playerInputs.length > MAX_PLAYERS) {
    showFormError(
      form,
      `عدد اللاعبين لازم يكون بين ${MIN_PLAYERS} و ${MAX_PLAYERS}`,
      playerInputs,
      playerInputs[0]
    );
    return;
  }

  const emptyInputs = playerInputs.filter((_, idx) => !names[idx]);
  if (emptyInputs.length > 0) {
    showFormError(
      form,
      "اكتب أسماء كل اللاعبين عشان نبدأ",
      emptyInputs,
      emptyInputs[0]
    );
    return;
  }

  // Case-insensitive duplicate check highlighting ALL colliding inputs
  const byLower = new Map();
  names.forEach((name, idx) => {
    const key = name.toLowerCase();
    const list = byLower.get(key) ?? [];
    list.push(playerInputs[idx]);
    byLower.set(key, list);
  });

  const duplicateInputs = [];
  for (const list of byLower.values()) {
    if (list.length > 1) {
      duplicateInputs.push(...list);
    }
  }

  if (duplicateInputs.length > 0) {
    showFormError(
      form,
      "في أسماء مكررة — اختاروا أسماء مختلفة لكل لاعب",
      duplicateInputs,
      duplicateInputs[1] ?? duplicateInputs[0]
    );
    return;
  }

  const categoryInput = form.querySelector('input[name="category"]:checked');
  const difficultyInput = form.querySelector('input[name="difficulty"]:checked');
  const categoryFieldset = form.querySelector('fieldset[data-field="category"]');
  const difficultyFieldset = form.querySelector(
    'fieldset[data-field="difficulty"]'
  );

  if (!categoryInput) {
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

  if (!difficultyInput) {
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

  render(
    game.start({
      players: names,
      category: categoryInput.value,
      difficulty: difficultyInput.value,
    }),
    { announce: game.getScreenAnnouncement() }
  );
});

// ---------- Reactive Validation Cleanup ----------
function handleSetupFieldEdit(e) {
  const form = e.target.closest("#start-form");
  if (!form) return;

  if (e.target.matches('input[name="player"]')) {
    form
      .querySelectorAll('input[name="player"][aria-invalid="true"]')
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

  if (action === "add-player") {
    const form = btn.closest("#start-form");
    if (form) handleAddPlayer(form);
    return;
  }

  if (action === "remove-player") {
    const form = btn.closest("#start-form");
    if (form) handleRemovePlayer(form, btn);
    return;
  }

  if (action === "answer") {
    if (isAdvancing) return;
    const index = Number(btn.dataset.index);
    if (Number.isNaN(index)) return;

    isAdvancing = true;
    btn.classList.add("is-selected");
    root.querySelectorAll(".answer, .lifeline-btn").forEach((control) => {
      control.disabled = true;
    });

    const delay = prefersReducedMotion() ? 0 : 220;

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

    case "start-match":
      render(game.startMatch(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "start-tiebreaker":
      render(game.startTieBreaker(), {
        announce: game.getScreenAnnouncement(),
      });
      break;

    case "lifeline-5050":
      render(game.useFiftyFifty(), {
        focus: false,
        resetScroll: false,
        announce: "تم حذف إجابتين غلط",
      });
      root
        .querySelector(".answer:not(:disabled)")
        ?.focus({ preventScroll: true });
      break;

    case "lifeline-swap":
      render(game.useSwapQuestion(), {
        announce: "تم تغيير السؤال — " + game.getScreenAnnouncement(),
      });
      break;

    case "lifeline-pass":
      render(game.togglePassPicker(), {
        focus: false,
        resetScroll: false,
      });
      (
        root.querySelector(".pass-target-btn") ??
        root.querySelector('[data-action="lifeline-pass"]')
      )?.focus({ preventScroll: true });
      break;

    case "pass-target": {
      const targetIndex = Number(btn.dataset.targetIndex);
      if (Number.isNaN(targetIndex)) break;
      render(game.passQuestionTo(targetIndex), {
        announce: game.getScreenAnnouncement(),
      });
      break;
    }

    case "pass-cancel":
      render(game.togglePassPicker(false), {
        focus: false,
        resetScroll: false,
      });
      root
        .querySelector('[data-action="lifeline-pass"]')
        ?.focus({ preventScroll: true });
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
  e.preventDefault();

  if (game.isMatchActive()) {
    if (exitDialog && typeof exitDialog.showModal === "function") {
      exitDialog.showModal();
    }
    return;
  }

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
      render(game.discardSaved(), {
        announce: game.getScreenAnnouncement(),
      });
    }
    return;
  }

  if (e.target === exitDialog) {
    exitDialog.close();
  }
});
