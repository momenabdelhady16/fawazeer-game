import * as storage from "../storage/storage.js";
import * as view from "./templates.js";

// ==========================================
// Constants
// ==========================================
const STORAGE_KEY = "fawazeer_match_v3";

const CATEGORY_MAP = {
  general: "generalKnowledge",
  geography: "geography",
  history: "history",
  places: "places",
  soccer: "football",
};

const CATEGORY_LABELS = {
  general: "ثقافة عامة",
  geography: "جغرافيا",
  history: "تاريخ",
  places: "أماكن",
  soccer: "كرة قدم",
};

const DIFFICULTY_LABELS = {
  easy: "سهل 😎",
  medium: "متوسط 🤔",
  hard: "صعب 🔥",
};

const FALLBACK_ORDER = {
  easy: ["easy", "medium", "hard"],
  medium: ["medium", "easy", "hard"],
  hard: ["hard", "medium", "easy"],
};

const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const RESUMABLE_PHASES = new Set([
  "welcome",
  "quiz",
  "tiebreaker-intro",
  "result",
]);

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const QUESTIONS_PER_PLAYER = 6;
const TIEBREAKER_QUESTIONS = 2;
const WRONG_PER_QUESTION = 3;

// ==========================================
// State
// ==========================================
let state = createState();
let lastHtml = "";

function createState({ usedByCategory = {}, usedDares = [] } = {}) {
  const clonedUsed = {};
  for (const [k, list] of Object.entries(usedByCategory)) {
    if (Array.isArray(list)) clonedUsed[k] = [...list];
  }

  return {
    phase: "home", // "home" | "welcome" | "quiz" | "tiebreaker-intro" | "result" | "bye"
    players: [],
    category: null,
    difficulty: null,
    scores: [],
    lifelines: [],
    round: 0,
    turn: 0,
    activeQuestion: null,
    usedByCategory: clonedUsed,
    usedDares: Array.isArray(usedDares) ? [...usedDares] : [],
    history: [],
    tieBreaker: null,
    losers: [],
    currentDare: null,
  };
}

const emit = (html) => (lastHtml = html);

// ==========================================
// Session Persistence (DOM-free)
// ==========================================
function getSessionStore() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function saveSnapshot() {
  const store = getSessionStore();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearSnapshot() {
  const store = getSessionStore();
  if (!store) return;
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isValidLifeline(entry) {
  return (
    entry &&
    typeof entry === "object" &&
    typeof entry.fiftyFifty === "boolean" &&
    typeof entry.swapQuestion === "boolean" &&
    typeof entry.passQuestion === "boolean"
  );
}

function isValidActiveQuestion(q, playerCount) {
  return (
    q &&
    typeof q === "object" &&
    typeof q.question === "string" &&
    Array.isArray(q.options) &&
    q.options.length === 4 &&
    Number.isInteger(q.correctIdx) &&
    q.correctIdx >= 0 &&
    q.correctIdx < 4 &&
    Array.isArray(q.eliminated) &&
    (q.passedFrom === null ||
      (Number.isInteger(q.passedFrom) &&
        q.passedFrom >= 0 &&
        q.passedFrom < playerCount)) &&
    Number.isInteger(q.answeringPlayer) &&
    q.answeringPlayer >= 0 &&
    q.answeringPlayer < playerCount &&
    typeof q.showingPassPicker === "boolean"
  );
}

function isValidTieBreaker(tb, playerCount) {
  if (!tb || typeof tb !== "object") return false;
  if (!Array.isArray(tb.candidates) || tb.candidates.length < 2) return false;
  if (
    !tb.candidates.every(
      (idx) => Number.isInteger(idx) && idx >= 0 && idx < playerCount
    )
  ) {
    return false;
  }
  if (
    !Number.isInteger(tb.round) ||
    tb.round < 0 ||
    tb.round > TIEBREAKER_QUESTIONS
  ) {
    return false;
  }
  if (
    !Number.isInteger(tb.cursor) ||
    tb.cursor < 0 ||
    tb.cursor >= tb.candidates.length
  ) {
    return false;
  }
  if (!tb.scores || typeof tb.scores !== "object") return false;
  return true;
}

function readValidSnapshot() {
  const store = getSessionStore();
  if (!store) return null;

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object") return null;
    if (!RESUMABLE_PHASES.has(parsed.phase)) return null;
    if (
      !Array.isArray(parsed.players) ||
      parsed.players.length < MIN_PLAYERS ||
      parsed.players.length > MAX_PLAYERS ||
      !parsed.players.every((p) => typeof p === "string" && p.trim().length > 0)
    ) {
      return null;
    }

    const playerCount = parsed.players.length;
    if (!Object.hasOwn(CATEGORY_MAP, parsed.category)) return null;
    if (!VALID_DIFFICULTIES.has(parsed.difficulty)) return null;

    if (
      !Array.isArray(parsed.scores) ||
      parsed.scores.length !== playerCount ||
      !parsed.scores.every((s) => typeof s === "number" && Number.isFinite(s))
    ) {
      return null;
    }

    if (
      !Array.isArray(parsed.lifelines) ||
      parsed.lifelines.length !== playerCount ||
      !parsed.lifelines.every(isValidLifeline)
    ) {
      return null;
    }

    if (
      !Number.isInteger(parsed.round) ||
      parsed.round < 0 ||
      parsed.round > QUESTIONS_PER_PLAYER
    ) {
      return null;
    }

    if (
      !Number.isInteger(parsed.turn) ||
      parsed.turn < 0 ||
      parsed.turn >= playerCount
    ) {
      return null;
    }

    if (parsed.phase === "quiz") {
      if (!isValidActiveQuestion(parsed.activeQuestion, playerCount)) {
        return null;
      }
      if (
        parsed.tieBreaker !== null &&
        !isValidTieBreaker(parsed.tieBreaker, playerCount)
      ) {
        return null;
      }
    }

    if (parsed.phase === "tiebreaker-intro") {
      if (!isValidTieBreaker(parsed.tieBreaker, playerCount)) return null;
    }

    if (parsed.phase === "result") {
      if (
        !Array.isArray(parsed.losers) ||
        parsed.losers.length < 1 ||
        typeof parsed.currentDare !== "string"
      ) {
        return null;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

// ==========================================
// General Utilities & Distractor Shape-Matching
// ==========================================
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

function kindOf(text) {
  const s = String(text).trim();
  if (/^[٠-٩0-9]+([.٫,][٠-٩0-9]+)?$/.test(s)) return "number";
  if (/^[A-Za-z0-9²₂₃+\-=()./# ]+$/.test(s)) return "latin";
  if (/[٠-٩0-9]/.test(s) && /(هـ|ق\.م)/.test(s)) return "era";
  if (/[٠-٩0-9]/.test(s)) return "unit";
  return "text";
}

function shapeKey(text) {
  const s = String(text).trim();
  const kind = kindOf(s);
  if (kind === "number") return `number-${s.length}`;
  if (kind === "text") return `text-${Math.min(s.split(/\s+/).length, 3)}`;
  return kind;
}

function pickWrongAnswers(picked, wrongPool) {
  const correct = new Set(picked.map((q) => q.correctAnswer));

  const pool = [...new Set(wrongPool)]
    .filter((a) => !correct.has(a))
    .map((text) => {
      const key = shapeKey(text);
      return { text, key, kind: key.split("-")[0] };
    });

  const taken = new Set();

  return picked.map((q) => {
    const key = shapeKey(q.correctAnswer);
    const kind = key.split("-")[0];
    const free = pool.filter((w) => !taken.has(w.text));

    const mine = [
      ...shuffle(free.filter((w) => w.key === key)),
      ...shuffle(free.filter((w) => w.key !== key && w.kind === kind)),
      ...shuffle(free.filter((w) => w.kind !== kind)),
    ]
      .slice(0, WRONG_PER_QUESTION)
      .map((w) => w.text);

    mine.forEach((t) => taken.add(t));
    return mine;
  });
}

// ==========================================
// Question & Dare Drawing
// ==========================================
function findUnusedCandidate(byDifficulty, order, usedSet) {
  for (const diff of order) {
    const bank = byDifficulty[diff] ?? [];
    const unused = [];
    for (let idx = 0; idx < bank.length; idx++) {
      if (!usedSet.has(`${diff}:${idx}`)) {
        unused.push(idx);
      }
    }
    if (unused.length > 0) {
      return { diff, idx: pickOne(unused) };
    }
  }
  return null;
}

function drawQuestion() {
  const [byDifficulty, wrongPool] = storage[CATEGORY_MAP[state.category]];
  const order = FALLBACK_ORDER[state.difficulty] ?? FALLBACK_ORDER.medium;

  if (!Array.isArray(state.usedByCategory[state.category])) {
    state.usedByCategory[state.category] = [];
  }

  let usedSet = new Set(state.usedByCategory[state.category]);
  let found = findUnusedCandidate(byDifficulty, order, usedSet);

  // If all 3 difficulties are exhausted across matches, reset older history
  // while protecting questions already seen in the current match.
  if (!found) {
    const activeTexts = new Set(state.history.map((h) => h.question));
    if (state.activeQuestion?.question) {
      activeTexts.add(state.activeQuestion.question);
    }

    const currentMatchKeys = [];
    for (const diff of order) {
      const bank = byDifficulty[diff] ?? [];
      bank.forEach((q, idx) => {
        if (activeTexts.has(q.question)) {
          currentMatchKeys.push(`${diff}:${idx}`);
        }
      });
    }

    state.usedByCategory[state.category] = currentMatchKeys;
    usedSet = new Set(currentMatchKeys);
    found = findUnusedCandidate(byDifficulty, order, usedSet);

    if (!found) {
      state.usedByCategory[state.category] = [];
      usedSet = new Set();
      found = findUnusedCandidate(byDifficulty, order, usedSet);
    }
  }

  const picked = byDifficulty[found.diff][found.idx];
  state.usedByCategory[state.category].push(`${found.diff}:${found.idx}`);

  const [wrongs] = pickWrongAnswers([picked], wrongPool);
  const options = shuffle([picked.correctAnswer, ...wrongs]);

  return {
    question: picked.question,
    options,
    correctIdx: options.indexOf(picked.correctAnswer),
  };
}

function createActiveQuestion(answeringPlayer) {
  const drawn = drawQuestion();
  return {
    question: drawn.question,
    options: drawn.options,
    correctIdx: drawn.correctIdx,
    eliminated: [],
    passedFrom: null,
    answeringPlayer,
    showingPassPicker: false,
  };
}

function drawNonRepeatingDare() {
  const total = storage.punishments.length;
  const currentIdx =
    state.currentDare !== null
      ? storage.punishments.indexOf(state.currentDare)
      : -1;

  let usedSet = new Set(state.usedDares);
  let candidates = Array.from({ length: total }, (_, i) => i).filter(
    (i) => !usedSet.has(i)
  );

  if (candidates.length === 0) {
    state.usedDares = currentIdx >= 0 ? [currentIdx] : [];
    usedSet = new Set(state.usedDares);
    candidates = Array.from({ length: total }, (_, i) => i).filter(
      (i) => !usedSet.has(i)
    );
  }

  const pickedIdx = pickOne(candidates);
  state.usedDares.push(pickedIdx);
  state.currentDare = storage.punishments[pickedIdx];
  return state.currentDare;
}

// ==========================================
// Active Phase Renderer
// ==========================================
function getNextPlayerName() {
  if (state.tieBreaker) {
    const { candidates, cursor, round } = state.tieBreaker;
    if (cursor + 1 < candidates.length) {
      return state.players[candidates[cursor + 1]] ?? "";
    }
    if (round + 1 < TIEBREAKER_QUESTIONS) {
      return state.players[candidates[0]] ?? "";
    }
    return "";
  }

  if (state.activeQuestion?.passedFrom !== null) {
    return state.players[state.turn] ?? "";
  }

  if (
    state.round === QUESTIONS_PER_PLAYER - 1 &&
    state.turn === state.players.length - 1
  ) {
    return "";
  }

  return state.players[(state.turn + 1) % state.players.length] ?? "";
}

function renderActivePhase() {
  switch (state.phase) {
    case "welcome":
      return view.welcomeTemplate({
        players: state.players,
        categoryName: CATEGORY_LABELS[state.category],
        difficultyLabel: DIFFICULTY_LABELS[state.difficulty],
        questionsPerPlayer: QUESTIONS_PER_PLAYER,
      });

    case "tiebreaker-intro":
      return view.tieBreakerIntroTemplate({
        players: state.players,
        candidates: state.tieBreaker?.candidates ?? [],
      });

    case "quiz": {
      const q = state.activeQuestion;
      const isTieBreaker = state.tieBreaker !== null;
      const currentRound = isTieBreaker ? state.tieBreaker.round : state.round;
      const totalRounds = isTieBreaker
        ? TIEBREAKER_QUESTIONS
        : QUESTIONS_PER_PLAYER;
      const currentLifelines = isTieBreaker
        ? { fiftyFifty: false, swapQuestion: false, passQuestion: false }
        : state.lifelines[state.turn];

      return view.questionTemplate({
        players: state.players,
        turn: state.turn,
        answeringPlayer: q.answeringPlayer,
        passedFrom: q.passedFrom,
        round: currentRound,
        totalRounds,
        categoryName: CATEGORY_LABELS[state.category],
        question: q.question,
        options: q.options,
        eliminated: q.eliminated,
        lifelines: currentLifelines,
        showingPassPicker: q.showingPassPicker,
        isTieBreaker,
        tieBreakerCandidates: state.tieBreaker?.candidates ?? null,
        nextPlayerName: getNextPlayerName(),
      });
    }

    case "result":
      return view.resultTemplate({
        players: state.players,
        scores: state.scores,
        tieBreaker: state.tieBreaker,
        losers: state.losers,
        punishment: state.currentDare,
        history: state.history,
      });

    case "bye":
      return view.byeTemplate();

    case "home":
    default:
      return view.homeTemplate({ hasSavedMatch: hasSavedMatch() });
  }
}

// ==========================================
// Public Engine API (Controller Interface)
// ==========================================
export function hasSavedMatch() {
  return readValidSnapshot() !== null;
}

export function homePage(prefill = {}) {
  state.phase = "home";
  const showSaved = prefill.hasSavedMatch ?? hasSavedMatch();
  return emit(
    view.homeTemplate({
      players: prefill.players ?? ["", ""],
      category: prefill.category ?? "",
      difficulty: prefill.difficulty ?? "medium",
      hasSavedMatch: showSaved,
    })
  );
}

export function resumeSaved() {
  const saved = readValidSnapshot();
  if (!saved) return homePage({ hasSavedMatch: false });

  state = {
    ...createState({
      usedByCategory: saved.usedByCategory ?? {},
      usedDares: saved.usedDares ?? [],
    }),
    ...saved,
  };
  return emit(renderActivePhase());
}

export function discardSaved() {
  clearSnapshot();
  state = createState();
  return homePage({ hasSavedMatch: false });
}

export function start({ players, category, difficulty }) {
  const cleanPlayers = (Array.isArray(players) ? players : [])
    .map((name) => String(name ?? "").trim())
    .filter(Boolean)
    .slice(0, MAX_PLAYERS);

  if (
    cleanPlayers.length < MIN_PLAYERS ||
    !Object.hasOwn(CATEGORY_MAP, category) ||
    !VALID_DIFFICULTIES.has(difficulty)
  ) {
    return lastHtml || homePage();
  }

  state = createState({
    usedByCategory: state.usedByCategory,
    usedDares: state.usedDares,
  });

  state.phase = "welcome";
  state.players = cleanPlayers;
  state.category = category;
  state.difficulty = difficulty;
  state.scores = cleanPlayers.map(() => 0);
  state.lifelines = cleanPlayers.map(() => ({
    fiftyFifty: true,
    swapQuestion: true,
    passQuestion: true,
  }));
  state.round = 0;
  state.turn = 0;

  saveSnapshot();
  return emit(renderActivePhase());
}

export function startMatch() {
  if (state.phase !== "welcome") return lastHtml;

  state.round = 0;
  state.turn = 0;
  state.activeQuestion = createActiveQuestion(0);
  state.phase = "quiz";

  saveSnapshot();
  return emit(renderActivePhase());
}

export function startTieBreaker() {
  if (state.phase !== "tiebreaker-intro" || !state.tieBreaker) return lastHtml;

  state.tieBreaker.round = 0;
  state.tieBreaker.cursor = 0;
  const firstCandidate = state.tieBreaker.candidates[0];
  state.activeQuestion = createActiveQuestion(firstCandidate);
  state.phase = "quiz";

  saveSnapshot();
  return emit(renderActivePhase());
}

export function useFiftyFifty() {
  if (
    state.phase !== "quiz" ||
    !state.activeQuestion ||
    state.tieBreaker !== null ||
    state.activeQuestion.passedFrom !== null
  ) {
    return lastHtml;
  }

  const playerLifelines = state.lifelines[state.turn];
  if (!playerLifelines?.fiftyFifty || state.activeQuestion.eliminated.length > 0) {
    return lastHtml;
  }

  const wrongIndices = state.activeQuestion.options
    .map((_, idx) => idx)
    .filter((idx) => idx !== state.activeQuestion.correctIdx);

  state.activeQuestion.eliminated = shuffle(wrongIndices).slice(0, 2);
  state.activeQuestion.showingPassPicker = false;
  playerLifelines.fiftyFifty = false;

  saveSnapshot();
  return emit(renderActivePhase());
}

export function useSwapQuestion() {
  if (
    state.phase !== "quiz" ||
    !state.activeQuestion ||
    state.tieBreaker !== null ||
    state.activeQuestion.passedFrom !== null
  ) {
    return lastHtml;
  }

  const playerLifelines = state.lifelines[state.turn];
  if (!playerLifelines?.swapQuestion) return lastHtml;

  playerLifelines.swapQuestion = false;
  state.activeQuestion = createActiveQuestion(state.turn);

  saveSnapshot();
  return emit(renderActivePhase());
}

export function togglePassPicker(show) {
  if (
    state.phase !== "quiz" ||
    !state.activeQuestion ||
    state.tieBreaker !== null ||
    state.activeQuestion.passedFrom !== null
  ) {
    return lastHtml;
  }

  const playerLifelines = state.lifelines[state.turn];
  if (!playerLifelines?.passQuestion) return lastHtml;

  state.activeQuestion.showingPassPicker =
    typeof show === "boolean" ? show : !state.activeQuestion.showingPassPicker;

  saveSnapshot();
  return emit(renderActivePhase());
}

export function passQuestionTo(targetIndex) {
  if (
    state.phase !== "quiz" ||
    !state.activeQuestion ||
    state.tieBreaker !== null ||
    state.activeQuestion.passedFrom !== null
  ) {
    return lastHtml;
  }

  const playerLifelines = state.lifelines[state.turn];
  if (!playerLifelines?.passQuestion) return lastHtml;

  if (
    !Number.isInteger(targetIndex) ||
    targetIndex < 0 ||
    targetIndex >= state.players.length ||
    targetIndex === state.turn
  ) {
    return lastHtml;
  }

  playerLifelines.passQuestion = false;
  state.activeQuestion.passedFrom = state.turn;
  state.activeQuestion.answeringPlayer = targetIndex;
  state.activeQuestion.showingPassPicker = false;

  saveSnapshot();
  return emit(renderActivePhase());
}

export function answer(index) {
  if (state.phase !== "quiz" || !state.activeQuestion) return lastHtml;
  const q = state.activeQuestion;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= q.options.length ||
    q.eliminated.includes(index)
  ) {
    return lastHtml;
  }

  const isCorrect = index === q.correctIdx;

  // 1. Passed question resolution (Meaning A)
  if (q.passedFrom !== null) {
    const answeringIdx = q.answeringPlayer;
    if (isCorrect) {
      state.scores[answeringIdx] += 1;
    } else {
      state.scores[answeringIdx] = Math.max(0, state.scores[answeringIdx] - 1);
    }

    state.history.push({
      round: state.round,
      playerIndex: answeringIdx,
      passedFrom: q.passedFrom,
      question: q.question,
      options: q.options,
      correctIdx: q.correctIdx,
      chosenIdx: index,
      isTieBreaker: false,
    });

    // Original player receives a fresh replacement question to complete their turn
    state.activeQuestion = createActiveQuestion(state.turn);
    saveSnapshot();
    return emit(renderActivePhase());
  }

  // 2. Sudden-death tie-breaker resolution
  if (state.tieBreaker !== null) {
    const tb = state.tieBreaker;
    const answeringIdx = q.answeringPlayer;
    if (isCorrect) {
      tb.scores[answeringIdx] = (tb.scores[answeringIdx] ?? 0) + 1;
    }

    state.history.push({
      round: tb.round,
      playerIndex: answeringIdx,
      passedFrom: null,
      question: q.question,
      options: q.options,
      correctIdx: q.correctIdx,
      chosenIdx: index,
      isTieBreaker: true,
    });

    tb.cursor += 1;
    if (tb.cursor >= tb.candidates.length) {
      tb.cursor = 0;
      tb.round += 1;
    }

    if (tb.round < TIEBREAKER_QUESTIONS) {
      const nextCandidate = tb.candidates[tb.cursor];
      state.activeQuestion = createActiveQuestion(nextCandidate);
    } else {
      const minTbScore = Math.min(
        ...tb.candidates.map((idx) => tb.scores[idx] ?? 0)
      );
      state.losers = tb.candidates.filter(
        (idx) => (tb.scores[idx] ?? 0) === minTbScore
      );
      state.activeQuestion = null;
      drawNonRepeatingDare();
      state.phase = "result";
    }

    saveSnapshot();
    return emit(renderActivePhase());
  }

  // 3. Standard round-robin turn resolution
  const answeringIdx = state.turn;
  if (isCorrect) {
    state.scores[answeringIdx] += 1;
  }

  state.history.push({
    round: state.round,
    playerIndex: answeringIdx,
    passedFrom: null,
    question: q.question,
    options: q.options,
    correctIdx: q.correctIdx,
    chosenIdx: index,
    isTieBreaker: false,
  });

  state.turn = (state.turn + 1) % state.players.length;
  if (state.turn === 0) {
    state.round += 1;
  }

  if (state.round < QUESTIONS_PER_PLAYER) {
    state.activeQuestion = createActiveQuestion(state.turn);
  } else {
    const minScore = Math.min(...state.scores);
    const lowestIndices = state.scores
      .map((score, idx) => (score === minScore ? idx : -1))
      .filter((idx) => idx >= 0);

    if (lowestIndices.length === 1) {
      state.losers = lowestIndices;
      state.tieBreaker = null;
      state.activeQuestion = null;
      drawNonRepeatingDare();
      state.phase = "result";
    } else {
      state.tieBreaker = {
        candidates: lowestIndices,
        round: 0,
        cursor: 0,
        scores: Object.fromEntries(lowestIndices.map((idx) => [idx, 0])),
      };
      state.activeQuestion = null;
      state.phase = "tiebreaker-intro";
    }
  }

  saveSnapshot();
  return emit(renderActivePhase());
}

export function rerollDare() {
  if (state.phase !== "result" || state.losers.length === 0) return lastHtml;
  drawNonRepeatingDare();
  saveSnapshot();
  return emit(renderActivePhase());
}

export function rematchSamePlayers() {
  const prevPlayers =
    state.players.length >= MIN_PLAYERS ? [...state.players] : ["", ""];
  const prevCategory = state.category ?? "";
  const prevDifficulty = state.difficulty ?? "medium";
  const usedByCategory = state.usedByCategory;
  const usedDares = state.usedDares;

  clearSnapshot();
  state = createState({ usedByCategory, usedDares });
  return homePage({
    players: prevPlayers,
    category: prevCategory,
    difficulty: prevDifficulty,
    hasSavedMatch: false,
  });
}

export function rematchNewPlayers() {
  clearSnapshot();
  state = createState();
  return homePage({ hasSavedMatch: false });
}

export function exitGame() {
  clearSnapshot();
  state = createState();
  state.phase = "bye";
  return emit(renderActivePhase());
}

export function goHome() {
  clearSnapshot();
  state = createState();
  return homePage({ hasSavedMatch: false });
}

export function isMatchActive() {
  return (
    state.phase === "welcome" ||
    state.phase === "quiz" ||
    state.phase === "tiebreaker-intro"
  );
}

export function getScreenAnnouncement() {
  switch (state.phase) {
    case "welcome":
      return `أهلاً بكم في فوازير — ${state.players.length} لاعبين جاهزين للجولة الأولى`;
    case "tiebreaker-intro": {
      const names = (state.tieBreaker?.candidates ?? [])
        .map((idx) => state.players[idx])
        .join(" و ");
      return `جولة فاصلة بين ${names}، سؤالين لكل لاعب`;
    }
    case "quiz": {
      const q = state.activeQuestion;
      if (!q) return "شاشة السؤال";
      const playerName = state.players[q.answeringPlayer] ?? "";
      if (q.passedFrom !== null) {
        const fromName = state.players[q.passedFrom] ?? "";
        return `سؤال محوّل من ${fromName} إلى ${playerName}`;
      }
      if (state.tieBreaker) {
        return `جولة فاصلة ${state.tieBreaker.round + 1} من ${TIEBREAKER_QUESTIONS}، دور ${playerName}`;
      }
      return `الجولة ${state.round + 1} من ${QUESTIONS_PER_PLAYER}، دور ${playerName}`;
    }
    case "result": {
      if (state.losers.length > 1) {
        const names = state.losers.map((idx) => state.players[idx]).join(" و ");
        return `النتيجة طلعت: عقوبة مشتركة على ${names}`;
      }
      const loser = state.players[state.losers[0]] ?? "";
      return `النتيجة طلعت: الخسران هو ${loser}`;
    }
    case "bye":
      return "خلص التحدي، نورتوا القعدة";
    case "home":
    default:
      return "شاشة إعداد التحدي";
  }
}
