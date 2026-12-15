import * as storage from "../storage/storage.js";
import * as view from "./templates.js";

// ==========================================
// ثوابت
// ==========================================
const STORAGE_KEY = "fawazeer_match_v2";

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

const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const RESUMABLE_PHASES = new Set(["welcome", "quiz", "result"]);

const QUESTIONS_PER_PLAYER = 6;
const WRONG_PER_QUESTION = 3;

// ==========================================
// الـ state
// ==========================================
let state = createState();
let lastHtml = "";

function createState({ usedByPool = {}, usedDares = [] } = {}) {
  const clonedPools = {};
  for (const [k, list] of Object.entries(usedByPool)) {
    if (Array.isArray(list)) clonedPools[k] = [...list];
  }

  return {
    phase: "home", // "home" | "welcome" | "quiz" | "result" | "bye"
    players: [], // [p1, p2]
    category: null, // "general" | "geography" | "history" | "places" | "soccer" | null
    difficulty: null, // "easy" | "medium" | "hard" | null
    scores: [0, 0], // [number, number]
    turn: 0, // 0 | 1
    cursor: 0, // 0..5
    usedByPool: clonedPools, // { "general:medium": number[] }
    usedDares: Array.isArray(usedDares) ? [...usedDares] : [], // number[]
    rounds: [[], []], // [{ question, options, correctIdx, chosenIdx }] per player
    currentDare: null, // string | null
  };
}

const emit = (html) => (lastHtml = html);

// ==========================================
// تخزين الجلسة (sessionStorage بدون لمس الـ DOM)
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
    // ignore quota / private-mode storage errors
  }
}

function clearSnapshot() {
  const store = getSessionStore();
  if (!store) return;
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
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
    if (!Array.isArray(parsed.players) || parsed.players.length !== 2) return null;
    if (!parsed.players[0] || !parsed.players[1]) return null;
    if (!Object.hasOwn(CATEGORY_MAP, parsed.category)) return null;
    if (!VALID_DIFFICULTIES.has(parsed.difficulty)) return null;
    if (!Array.isArray(parsed.scores) || parsed.scores.length !== 2) return null;
    if (parsed.turn !== 0 && parsed.turn !== 1) return null;
    if (!Array.isArray(parsed.rounds) || parsed.rounds.length !== 2) return null;

    if (parsed.phase === "quiz") {
      const turnRound = parsed.rounds[parsed.turn];
      if (
        !Array.isArray(turnRound) ||
        turnRound.length !== QUESTIONS_PER_PLAYER ||
        typeof parsed.cursor !== "number" ||
        parsed.cursor < 0 ||
        parsed.cursor >= QUESTIONS_PER_PLAYER ||
        !turnRound[parsed.cursor]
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
// طبقة الداتا (storage.js)
// ==========================================
function getCategoryData(category, difficulty) {
  const [byDifficulty, wrongPool] = storage[CATEGORY_MAP[category]];
  return { questions: byDifficulty[difficulty], wrongPool };
}

// سحب عقوبة بدون تكرار لحد ما الـ 100 يخلصوا
function drawNonRepeatingDare() {
  const total = storage.punishments.length;
  const currentIdx =
    state.currentDare !== null ? storage.punishments.indexOf(state.currentDare) : -1;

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
// أدوات عامة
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

function randomIndexes(min, max, count, exclude) {
  const all = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  let candidates = all.filter((i) => !exclude.has(i));
  if (candidates.length < count) candidates = all;
  return shuffle(candidates).slice(0, count);
}

// ==========================================
// اختيار الإجابات الغلط بنفس "شكل" الإجابة الصح
// ==========================================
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
// تجهيز جولة لاعب واحد
// ==========================================
function buildRound() {
  const { questions, wrongPool } = getCategoryData(state.category, state.difficulty);
  const poolKey = `${state.category}:${state.difficulty}`;
  const prevUsed = Array.isArray(state.usedByPool[poolKey])
    ? state.usedByPool[poolKey]
    : [];

  // لو القسم صغير وخلصت أسئلته عبر الجولات، نصفر القديم مع الحفاظ على عدم تكرار أسئلة اللاعب الأول في نفس الجولة
  const currentMatchTurn0Texts = new Set(
    (state.rounds[0] ?? []).map((item) => item.question)
  );
  const currentMatchTurn0Indexes =
    state.turn === 1
      ? questions
          .map((q, idx) => (currentMatchTurn0Texts.has(q.question) ? idx : -1))
          .filter((idx) => idx >= 0)
      : [];

  let excludeSet = new Set([...prevUsed, ...currentMatchTurn0Indexes]);
  if (questions.length - excludeSet.size < QUESTIONS_PER_PLAYER) {
    excludeSet = new Set(currentMatchTurn0Indexes);
    state.usedByPool[poolKey] = [...currentMatchTurn0Indexes];
  }

  const indexes = randomIndexes(
    0,
    questions.length - 1,
    QUESTIONS_PER_PLAYER,
    excludeSet
  );
  state.usedByPool[poolKey] = [
    ...(state.usedByPool[poolKey] ?? []),
    ...indexes,
  ];

  const picked = indexes.map((i) => questions[i]);
  const wrongsPerQuestion = pickWrongAnswers(picked, wrongPool);

  state.rounds[state.turn] = picked.map((q, n) => {
    const options = shuffle([q.correctAnswer, ...wrongsPerQuestion[n]]);
    return {
      question: q.question,
      options,
      correctIdx: options.indexOf(q.correctAnswer),
      chosenIdx: null,
    };
  });
  state.cursor = 0;
}

// ==========================================
// رسم الشاشات حسب الـ phase الحالي
// ==========================================
function renderActivePhase() {
  switch (state.phase) {
    case "welcome":
      return view.welcomeTemplate({
        turn: state.turn,
        name: state.players[state.turn],
        prevPlayerName: state.turn === 1 ? state.players[0] : "",
      });

    case "quiz": {
      const currentItem = state.rounds[state.turn][state.cursor];
      return view.questionTemplate({
        turn: state.turn,
        categoryName: CATEGORY_LABELS[state.category],
        playerName: state.players[state.turn],
        number: state.cursor + 1,
        total: QUESTIONS_PER_PLAYER,
        question: currentItem.question,
        options: currentItem.options,
      });
    }

    case "result": {
      const [a, b] = state.scores;
      const scores = state.players.map((name, i) => ({
        name,
        score: state.scores[i],
      }));
      const tie = a === b;
      const loserIdx = a < b ? 0 : 1;
      const winnerIdx = loserIdx === 0 ? 1 : 0;

      return view.resultTemplate({
        tie,
        loserName: tie ? "" : state.players[loserIdx],
        winnerName: tie ? "" : state.players[winnerIdx],
        punishment: tie ? null : state.currentDare,
        scores,
        rounds: state.rounds,
        players: state.players,
      });
    }

    case "bye":
      return view.byeTemplate();

    case "home":
    default:
      return view.homeTemplate({ hasSavedMatch: hasSavedMatch() });
  }
}

// ==========================================
// الواجهة العامة للـ Controller (main.js)
// ==========================================

export function hasSavedMatch() {
  return readValidSnapshot() !== null;
}

export function homePage(prefill = {}) {
  state.phase = "home";
  const showSaved = prefill.hasSavedMatch ?? hasSavedMatch();
  return emit(
    view.homeTemplate({
      playerOne: prefill.playerOne ?? "",
      playerTwo: prefill.playerTwo ?? "",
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
      usedByPool: saved.usedByPool ?? {},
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

export function start({ playerOne, playerTwo, category, difficulty }) {
  state = createState({
    usedByPool: state.usedByPool,
    usedDares: state.usedDares,
  });
  state.phase = "welcome";
  state.players = [playerOne, playerTwo];
  state.category = category;
  state.difficulty = difficulty;
  state.turn = 0;
  saveSnapshot();
  return emit(renderActivePhase());
}

export function startTurn() {
  if (state.phase !== "welcome") return lastHtml;
  buildRound();
  state.phase = "quiz";
  saveSnapshot();
  return emit(renderActivePhase());
}

export function answer(index) {
  if (state.phase !== "quiz") return lastHtml;
  const currentRound = state.rounds[state.turn];
  const currentItem = currentRound?.[state.cursor];
  if (!currentItem) return lastHtml;

  currentItem.chosenIdx = index;
  if (index === currentItem.correctIdx) {
    state.scores[state.turn] += 1;
  }
  state.cursor += 1;

  if (state.cursor < QUESTIONS_PER_PLAYER) {
    saveSnapshot();
    return emit(renderActivePhase());
  }

  if (state.turn === 0) {
    state.turn = 1;
    state.cursor = 0;
    state.phase = "welcome";
    saveSnapshot();
    return emit(renderActivePhase());
  }

  state.phase = "result";
  if (state.scores[0] === state.scores[1]) {
    state.currentDare = null;
  } else {
    drawNonRepeatingDare();
  }
  saveSnapshot();
  return emit(renderActivePhase());
}

export function rerollDare() {
  if (state.phase !== "result") return lastHtml;
  if (state.scores[0] === state.scores[1]) return lastHtml;
  drawNonRepeatingDare();
  saveSnapshot();
  return emit(renderActivePhase());
}

export function rematchSamePlayers() {
  const [playerOne = "", playerTwo = ""] = state.players;
  const prevCategory = state.category ?? "";
  const prevDifficulty = state.difficulty ?? "medium";
  const usedByPool = state.usedByPool;
  const usedDares = state.usedDares;

  clearSnapshot();
  state = createState({ usedByPool, usedDares });
  return homePage({
    playerOne,
    playerTwo,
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
  return state.phase === "welcome" || state.phase === "quiz";
}

export function getScreenAnnouncement() {
  switch (state.phase) {
    case "welcome":
      return state.turn === 1
        ? `الدور التاني: خلص دور ${state.players[0]}، ناول الموبايل لـ ${state.players[1]}`
        : `الدور الأول: دورك يا ${state.players[0]}`;
    case "quiz":
      return `دور ${state.players[state.turn]}، سؤال ${state.cursor + 1} من ${QUESTIONS_PER_PLAYER}`;
    case "result": {
      const [a, b] = state.scores;
      if (a === b) return "النتيجة طلعت: تعادل، محدش هيتعاقب المرة دي";
      const loser = a < b ? state.players[0] : state.players[1];
      return `النتيجة طلعت: الخسران هو ${loser}`;
    }
    case "bye":
      return "خلص التحدي، نورتوا القعدة";
    case "home":
    default:
      return "شاشة إعداد التحدي";
  }
}
