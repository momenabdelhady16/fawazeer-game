// ==========================================
// لعبة الأسئلة: ملف واحد
// الأقسام بالترتيب:
// الإعدادات ← state ← الأسئلة ← التايمر ← التخزين ← القواعد ←
// الشاشات ← الـ controller ← القوالب ← الواجهة (DOM)
// ==========================================

// ملف الأسئلة بتاعك. الشكل المتوقع:
// questionsByCatLevel = { general: { easy: [ { text, options: [..4], correctIndex, isHard? } ], medium: [], hard: [] }, ... }
import { questionsByCatLevel, reserve } from "./data/questions.js";

// ==========================================
// [الإعدادات والثوابت]
// ==========================================

// ==========================================
// كل الأرقام والنصوص الثابتة في مكان واحد
// ==========================================

const POINTS = {
  correct: 10,
  hard: 20,
  incorrect: -5, // لما السؤال يتحوّل ويتجاوب غلط، أو لما الوقت يخلص
};

const QUESTION_SECONDS = 50;

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const MAX_QUESTIONS_PER_PLAYER = 10;

// الإعدادات الافتراضية (بتتحفظ تلقائيًا بعد أول لعبة)
const DEFAULT_SETTINGS = {
  playerNames: ["", ""],
  category: "general",
  difficulty: "easy",
  questionsPerPlayer: 6,
};

const STORAGE_KEY = "quiz-game:settings:v1";

const CATEGORY_LABELS = {
  general: "ثقافة عامة",
  geography: "جغرافيا",
  history: "تاريخ",
  places: "اماكن",
  soccer: "كرة قدم",
};

const DIFFICULTIES = [
  { value: "easy", label: "سهل 😎" },
  { value: "medium", label: "متوسط 🤔" },
  { value: "hard", label: "صعب 🔥" },
];

// نطاق الأسئلة المسموح بيه لكل كاتيجوري وليفل (اختياري)
const LEVEL_RANGES = {
  general: {
    easy: { min: 0, max: 100 },
    medium: { min: 0, max: 332 },
    hard: { min: 0, max: 100 },
  },
};

const DEFAULT_PUNISHMENTS = [
  "تعمل 10 ضغط قدام الكل",
  "تحكي موقف محرج حصل لك",
  "تتكلم بلهجة مختلفة الدور الجاي",
];

const OPTION_LETTERS = ["أ", "ب", "ج", "د"];

// ==========================================
// [شكل نتيجة الأوامر]
// ==========================================

// شكل موحد لنتيجة أي أمر: { ok: true, ... } أو { ok: false, reason }
const Yes = (data) => ({ ok: true, ...data });
const No = (reason) => ({ ok: false, reason });
const ok = Yes;
const fail = No;

// ==========================================
// [الـ state والإعدادات]
// ==========================================

// ==========================================
// شكل الـ state + تنضيف وفحص الإعدادات
// phase بيحدد الشاشة:
// register -> welcome -> question -> welcome -> question ... -> result -> playAgain -> (welcome | register | bye)
// ==========================================

function createPlayer(name, index) {
  return {
    id: index + 1,
    name,
    points: 0,
    correctCount: 0,
    used5050: false,
    usedswap: false,
    usedpass: false,
  };
}

// بتضمن إن الإعدادات سليمة مهما كان اللي جاي (من الفورم أو من التخزين)
function sanitizeSettings(input = {}) {
  const names = Array.isArray(input.playerNames)
    ? input.playerNames.map((n) => (typeof n === "string" ? n : ""))
    : [...DEFAULT_SETTINGS.playerNames];

  while (names.length < MIN_PLAYERS) names.push("");
  names.length = Math.min(names.length, MAX_PLAYERS);

  const category = Object.hasOwn(CATEGORY_LABELS, input.category)
    ? input.category
    : DEFAULT_SETTINGS.category;

  const difficulty = DIFFICULTIES.some((d) => d.value === input.difficulty)
    ? input.difficulty
    : DEFAULT_SETTINGS.difficulty;

  const perPlayerRaw = Math.floor(Number(input.questionsPerPlayer));
  const questionsPerPlayer =
    Number.isFinite(perPlayerRaw) && perPlayerRaw >= 1
      ? Math.min(perPlayerRaw, MAX_QUESTIONS_PER_PLAYER)
      : DEFAULT_SETTINGS.questionsPerPlayer;

  return { playerNames: names, category, difficulty, questionsPerPlayer };
}

// بتتأكد إن كل الأسماء مكتوبة ومش متكررة
function validateNames(playerNames) {
  const names = playerNames.map((n) => n.trim());

  if (names.some((n) => n === "")) return fail("اكتب أسماء كل اللاعبين");

  const seen = new Set();
  for (const name of names) {
    const key = name.toLowerCase();
    if (seen.has(key)) return fail(`الاسم "${name}" متكرر`);
    seen.add(key);
  }
  return ok({ names });
}

function createInitialState(savedSettings) {
  return {
    phase: "register",
    error: null,
    settings: sanitizeSettings(savedSettings ?? DEFAULT_SETTINGS),

    // بيانات الجولة الحالية
    players: [],
    questions: [],
    reserve: [],
    questionIndex: 0, // الأسئلة مجمعة حسب اللاعب: كل لاعب يجيب أسئلته قبل التالي
    responder: 0, // اللي هيجاوب (بيختلف عن صاحب الدور لو السؤال اتحوّل)
    passed: false,
    hidden: [], // الاختيارات المحذوفة بـ 50/50
    punishment: null,

    // بيفضل محفوظ بين الجولات عشان الأسئلة ماتتكررش
    seen: [],
  };
}

// ==========================================
// [اختيار الأسئلة]
// ==========================================

// ==========================================
// اختيار الأسئلة: دوال نقية (العشوائية بتيجي من برّه)
// ==========================================

const keyOf = (q) => String(q.id ?? q.text ?? q.question ?? "");

function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick(list, random = Math.random) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(random() * list.length)];
}

// الأسئلة المسموحة لكاتيجوري وليفل بعد تطبيق الـ range
function getPool(bank, category, level) {
  const list = bank?.[category]?.[level];
  if (!Array.isArray(list) || list.length === 0) return [];

  const range = LEVEL_RANGES[category]?.[level] || { min: 0, max: list.length - 1 };
  const min = Math.max(0, Math.min(range.min, list.length - 1));
  const max = Math.max(min, Math.min(range.max, list.length - 1));
  return list.slice(min, max + 1);
}

// بتجهّز جولة: أسئلة لكل لاعب، الجديدة الأول وبعدين اللي اتشافت قبل كده
function buildRound({ bank, settings, playersCount, seen, reserve, random }) {
  const needed = playersCount * settings.questionsPerPlayer;
  const pool = getPool(bank, settings.category, settings.difficulty);

  if (pool.length < needed) {
    return fail(`مفيش أسئلة كفاية: محتاج ${needed} سؤال والمتاح ${pool.length}`);
  }

  const seenSet = new Set(seen);
  const fresh = shuffle(pool.filter((q) => !seenSet.has(keyOf(q))), random);
  const old = shuffle(pool.filter((q) => seenSet.has(keyOf(q))), random);
  const ordered = [...fresh, ...old];

  return ok({
    questions: ordered.slice(0, needed),
    reserve: [...reserve, ...ordered.slice(needed)],
  });
}

// ==========================================
// [التايمر]
// ==========================================

// ==========================================
// تايمر مستقل: مابيعرفش حاجة عن اللعبة
// ==========================================

function createTimer({ onTick, onTimeUp } = {}) {
  let id = null;

  function stop() {
    if (id !== null) {
      clearInterval(id);
      id = null;
    }
  }

  function start(seconds) {
    stop();
    let left = seconds;
    onTick?.(left);

    id = setInterval(() => {
      left -= 1;
      onTick?.(left);

      if (left <= 0) {
        stop();
        onTimeUp?.();
      }
    }, 1000);
  }

  return { start, stop };
}

// ==========================================
// [حفظ الإعدادات]
// ==========================================

// ==========================================
// حفظ الإعدادات (الأسماء والكاتيجوري والليفل وعدد الأسئلة)
// بياخد adapter (زي localStorage) عشان نقدر نختبره من غير متصفح
// ==========================================

function createStorage(adapter) {
  return {
    loadSettings() {
      try {
        const raw = adapter?.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    saveSettings(settings) {
      try {
        adapter?.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch {
        // التخزين ممكن يكون مقفول (وضع الخصوصية): اللعبة تكمل عادي
      }
    },
  };
}

// ==========================================
// [قواعد اللعبة (reducer)]
// ==========================================

// ==========================================
// قواعد اللعبة كلها: دوال نقية (state قديم + action = state جديد).
// مفيش تايمر ولا DOM ولا تخزين هنا.
// ==========================================

// ---------- قراءة الـ state ----------

// كل لاعب يجيب أسئلته متتالية، وبعدها ينتقل الدور للاعب التالي.
const turnIndex = (s) => {
  if (s.players.length === 0) return 0;
  const questionsPerPlayer = Math.max(1, s.settings.questionsPerPlayer);
  return Math.min(
    Math.floor(s.questionIndex / questionsPerPlayer),
    s.players.length - 1,
  );
};
const currentQuestion = (s) => s.questions[s.questionIndex] ?? null;
const isOver = (s) => s.questionIndex >= s.questions.length;

// ---------- فحوصات الأوامر (بتستخدمها الـ reducer والـ controller والشاشات) ----------

function checkAnswer(state, choice) {
  if (state.phase !== "question") return fail("مفيش سؤال دلوقتي");

  const question = currentQuestion(state);
  const index = choice === "" || choice == null ? NaN : Number(choice);
  const valid =
    Array.isArray(question.options) &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < question.options.length &&
    !state.hidden.includes(index);

  return valid ? ok({ index }) : fail("اختيار مش صالح");
}

function evaluateAnswer(state, index) {
  const q = currentQuestion(state);
  const isCorrect = index === q.correctIndex;
  const points = isCorrect
    ? q.isHard
      ? POINTS.hard
      : POINTS.correct
    : state.passed
      ? POINTS.incorrect
      : 0;
  return { isCorrect, points };
}

function checkHelp(state, flag) {
  if (state.phase !== "question") return fail("مفيش سؤال دلوقتي");
  if (state.passed) return fail("السؤال اتحول بالفعل، مينفعش تستخدم مساعدة");
  if (state.players[turnIndex(state)][flag]) {
    return fail("إنت استخدمت المساعدة دي قبل كده");
  }
  return ok();
}

function checkFifty(state) {
  const base = checkHelp(state, "used5050");
  if (!base.ok) return base;

  const q = currentQuestion(state);
  const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correctIndex);
  return wrong.length >= 3 ? ok({ wrong }) : fail("السؤال ده مينفعش معاه 50/50");
}

function checkSwap(state) {
  const base = checkHelp(state, "usedswap");
  if (!base.ok) return base;
  return state.reserve.length > 0 ? ok() : fail("مفيش أسئلة احتياطية للتبديل");
}

// target اختياري: لو مااتحددش بيتحوّل للاعب اللي بعده
function checkPass(state, target) {
  const base = checkHelp(state, "usedpass");
  if (!base.ok) return base;

  const turn = turnIndex(state);
  const t =
    target === undefined || target === null || target === ""
      ? (turn + 1) % state.players.length
      : Number(target);

  if (!Number.isInteger(t) || !state.players[t] || t === turn) {
    return fail("مينفعش تحول السؤال للاعب ده");
  }
  return ok({ target: t });
}

// ---------- أدوات داخلية ----------

const updatePlayer = (players, index, fn) =>
  players.map((p, i) => (i === index ? fn(p) : p));

const addSeen = (seen, q) => {
  if (!q) return seen;
  const key = keyOf(q);
  return seen.includes(key) ? seen : [...seen, key];
};

// يقفل السؤال، ويعرض السؤال التالي لنفس اللاعب مباشرةً.
// تظهر شاشة الترحيب مجددًا عند انتهاء أسئلة اللاعب فقط.
function finishQuestion(state, players, { punishments, random }) {
  const next = {
    ...state,
    players,
    seen: addSeen(state.seen, currentQuestion(state)),
    questionIndex: state.questionIndex + 1,
    passed: false,
    hidden: [],
  };
  next.responder = turnIndex(next);

  if (isOver(next)) {
    return { ...next, phase: "result", punishment: pick(punishments, random) };
  }

  const playerFinished = turnIndex(state) !== turnIndex(next);
  return { ...next, phase: playerFinished ? "welcome" : "question" };
}

// بتبدأ جولة جديدة بالإعدادات دي (للبداية العادية وإعادة اللعب)
function startRound(state, rawSettings, { bank, reserve, random }) {
  const settings = sanitizeSettings(rawSettings);

  const names = validateNames(settings.playerNames);
  if (!names.ok) return { ...state, phase: "register", error: names.reason, settings };

  const round = buildRound({
    bank,
    settings,
    playersCount: names.names.length,
    seen: state.seen,
    reserve,
    random,
  });
  if (!round.ok) return { ...state, phase: "register", error: round.reason, settings };

  return {
    ...state,
    phase: "welcome",
    error: null,
    settings: { ...settings, playerNames: names.names },
    players: names.names.map(createPlayer),
    questions: round.questions,
    reserve: round.reserve,
    questionIndex: 0,
    responder: 0,
    passed: false,
    hidden: [],
    punishment: null,
  };
}

// ---------- الـ reducer ----------

function createReducer({
  bank = {},
  reserve = [],
  punishments = DEFAULT_PUNISHMENTS,
  random = Math.random,
} = {}) {
  const deps = { bank, reserve, punishments, random };

  return function reducer(state, action) {
    switch (action.type) {
      case "UPDATE_SETTINGS": {
        if (state.phase !== "register") return state;
        return { ...state, error: null, settings: sanitizeSettings(action.settings) };
      }

      case "START": {
        if (state.phase !== "register") return state;
        return startRound(state, action.settings ?? state.settings, deps);
      }

      case "REPLAY_SAME": {
        if (state.phase !== "playAgain") return state;
        return startRound(state, state.settings, deps);
      }

      case "CHANGE_SETTINGS": {
        if (state.phase !== "playAgain" && state.phase !== "bye") return state;
        return { ...state, phase: "register", error: null };
      }

      case "QUIT": {
        if (state.phase !== "playAgain") return state;
        return { ...state, phase: "bye" };
      }

      case "BEGIN_TURN": {
        if (state.phase !== "welcome") return state;
        return {
          ...state,
          phase: "question",
          responder: turnIndex(state),
          passed: false,
          hidden: [],
        };
      }

      case "ANSWER": {
        const check = checkAnswer(state, action.choice);
        if (!check.ok) return state;

        const { isCorrect, points } = evaluateAnswer(state, check.index);
        const players = updatePlayer(state.players, state.responder, (p) => ({
          ...p,
          points: p.points + points,
          correctCount: p.correctCount + (isCorrect ? 1 : 0),
        }));
        return finishQuestion(state, players, deps);
      }

      case "TIME_UP": {
        if (state.phase !== "question") return state;
        const players = updatePlayer(state.players, state.responder, (p) => ({
          ...p,
          points: p.points + POINTS.incorrect,
        }));
        return finishQuestion(state, players, deps);
      }

      case "USE_FIFTY": {
        const check = checkFifty(state);
        if (!check.ok) return state;

        const first = pick(check.wrong, random);
        const second = pick(check.wrong.filter((i) => i !== first), random);
        return {
          ...state,
          hidden: [first, second],
          players: updatePlayer(state.players, turnIndex(state), (p) => ({
            ...p,
            used5050: true,
          })),
        };
      }

      case "USE_SWAP": {
        const check = checkSwap(state);
        if (!check.ok) return state;

        const [replacement, ...rest] = state.reserve;
        const questions = [...state.questions];
        questions[state.questionIndex] = replacement;

        return {
          ...state,
          questions,
          reserve: rest,
          hidden: [],
          seen: addSeen(state.seen, currentQuestion(state)), // السؤال القديم اتشاف
          players: updatePlayer(state.players, turnIndex(state), (p) => ({
            ...p,
            usedswap: true,
          })),
        };
      }

      case "USE_PASS": {
        const check = checkPass(state, action.target);
        if (!check.ok) return state;

        return {
          ...state,
          responder: check.target,
          passed: true,
          hidden: [],
          players: updatePlayer(state.players, turnIndex(state), (p) => ({
            ...p,
            usedpass: true,
          })),
        };
      }

      case "FINISH_RESULT": {
        if (state.phase !== "result") return state;
        return { ...state, phase: "playAgain" };
      }

      default:
        return state;
    }
  };
}

// ==========================================
// [وصف الشاشات (selectors)]
// ==========================================

// ==========================================
// بتحوّل الـ state لوصف الشاشة اللي الواجهة هترسمه.
// دوال نقية: مفيش تعديل على أي حاجة.
// ==========================================

function selectRanking(players) {
  return [...players]
    .sort((a, b) => b.points - a.points)
    .map((p) => ({
      name: p.name,
      points: p.points,
      correctCount: p.correctCount,
      // لاعبين بنفس النقط ليهم نفس الترتيب
      rank: 1 + players.filter((o) => o.points > p.points).length,
    }));
}

function selectScreen(state) {
  const turn = turnIndex(state);
  const total = state.settings.questionsPerPlayer;
  const number = (state.questionIndex % total) + 1;

  switch (state.phase) {
    case "register":
      return { type: "register", error: state.error, settings: state.settings };

    case "welcome": {
      const player = state.players[turn];
      const isFirst = state.questionIndex === 0;
      return {
        type: "welcome",
        player,
        number,
        total,
        eyebrow: isFirst ? "الجولة بدأت" : "الدور التالي",
        welcomeLine: isFirst ? `هنبدأ بـ ${player.name}` : `دور ${player.name} دلوقتي`,
      };
    }

    case "question":
      return {
        type: "question",
        question: currentQuestion(state),
        playerName: state.players[state.responder].name,
        categoryName: CATEGORY_LABELS[state.settings.category],
        number,
        total,
        hidden: [...state.hidden],
        helps: {
          fifty: checkFifty(state).ok,
          swap: checkSwap(state).ok,
          pass: checkPass(state).ok,
        },
        // اللاعبين اللي ينفع السؤال يتحوّل لهم
        passTargets: state.players
          .map((p, index) => ({ index, name: p.name }))
          .filter((p) => p.index !== turn),
      };

    case "result": {
      const ranking = selectRanking(state.players);
      const lowest = ranking[ranking.length - 1].points;
      const losers = ranking.filter((p) => p.points === lowest).map((p) => p.name);
      return {
        type: "result",
        ranking,
        losers,
        isDraw: losers.length === ranking.length,
        punishment: state.punishment,
      };
    }

    case "playAgain": {
      const s = state.settings;
      return {
        type: "playAgain",
        summary: {
          playerNames: s.playerNames,
          categoryName: CATEGORY_LABELS[s.category],
          difficultyLabel: DIFFICULTIES.find((d) => d.value === s.difficulty)?.label,
          questionsPerPlayer: s.questionsPerPlayer,
        },
      };
    }

    default:
      return { type: "bye" };
  }
}

// ==========================================
// [الـ controller]
// ==========================================

// ==========================================
// الـ controller: بيربط الـ reducer (القواعد) بالآثار الجانبية
// (التايمر والتخزين) وبيقدّم أوامر بسيطة للواجهة.
// ==========================================

/**
 * @param {object}   options
 * @param {object}   options.data             { questionsByCatLevel, reserve, punishments }
 * @param {object}   options.storage          createStorage(...) (اختياري)
 * @param {function} options.random           مصدر العشوائية (للاختبار)
 * @param {number}   options.questionSeconds  وقت السؤال
 * @param {function} options.onChange         بتستلم وصف الشاشة بعد أي تغيير
 * @param {function} options.onTick           بتستلم الوقت المتبقي كل ثانية
 */
function createGame({
  data = {},
  storage = null,
  random = Math.random,
  questionSeconds = QUESTION_SECONDS,
  onChange = () => {},
  onTick = () => {},
} = {}) {
  const reducer = createReducer({
    bank: data.questionsByCatLevel || {},
    reserve: data.reserve || [],
    punishments: data.punishments || DEFAULT_PUNISHMENTS,
    random,
  });

  let state = createInitialState(storage?.loadSettings());
  let timeLeft = 0;

  const timer = createTimer({
    onTick: (t) => {
      timeLeft = t;
      onTick(t);
    },
    onTimeUp: () => dispatch({ type: "TIME_UP" }),
  });

  function getScreen() {
    const screen = selectScreen(state);
    return screen.type === "question" ? { ...screen, timeLeft } : screen;
  }

  // المكان الوحيد اللي بيغيّر الـ state، وبيشغّل الآثار الجانبية بناءً على التغيير
  function dispatch(action) {
    const prev = state;
    state = reducer(state, action);
    if (state === prev) return false;

    const wasQuestion = prev.phase === "question";
    const isQuestion = state.phase === "question";
    const advancedQuestion = prev.questionIndex !== state.questionIndex;
    if (!wasQuestion && isQuestion) timer.start(questionSeconds);
    else if (wasQuestion && isQuestion && advancedQuestion) timer.start(questionSeconds);
    if (wasQuestion && !isQuestion) timer.stop();

    // جولة جديدة بدأت: احفظ الإعدادات مرة واحدة.
    if ((action.type === "START" || action.type === "REPLAY_SAME") && state.phase === "welcome") {
      storage?.saveSettings(state.settings);
    }

    onChange(getScreen());
    return true;
  }

  // ---------- الأوامر ----------

  function updateSettings(settings) {
    if (state.phase !== "register") return fail("مش وقت تعديل الإعدادات");
    dispatch({ type: "UPDATE_SETTINGS", settings });
    return ok();
  }

  function start(settings) {
    if (state.phase !== "register") return fail("اللعبة شغالة بالفعل");
    dispatch({ type: "START", settings });
    return state.phase === "welcome" ? ok() : fail(state.error);
  }

  function replaySame() {
    if (state.phase !== "playAgain") return fail("اللعبة لسه ماخلصتش");
    dispatch({ type: "REPLAY_SAME" });
    return state.phase === "welcome" ? ok() : fail(state.error);
  }

  function changeSettings() {
    dispatch({ type: "CHANGE_SETTINGS" });
    return ok();
  }

  function quit() {
    dispatch({ type: "QUIT" });
    return ok();
  }

  function beginTurn() {
    if (state.phase !== "welcome") return fail("مش وقت بداية الدور");
    dispatch({ type: "BEGIN_TURN" });
    return ok();
  }

  function answer(choice) {
    const check = checkAnswer(state, choice);
    if (!check.ok) return check;

    const { isCorrect, points } = evaluateAnswer(state, check.index);
    dispatch({ type: "ANSWER", choice });
    return ok({ correct: isCorrect, points });
  }

  function useFiftyFifty() {
    const check = checkFifty(state);
    if (!check.ok) return check;
    dispatch({ type: "USE_FIFTY" });
    return ok({ hidden: [...state.hidden] });
  }

  function useSwap() {
    const check = checkSwap(state);
    if (!check.ok) return check;
    dispatch({ type: "USE_SWAP" });
    return ok();
  }

  function usePass(target) {
    const check = checkPass(state, target);
    if (!check.ok) return check;
    dispatch({ type: "USE_PASS", target });
    return ok({ responder: state.players[state.responder].name });
  }

  function finishResult() {
    if (state.phase !== "result") return fail("اللعبة لسه ماخلصتش");
    dispatch({ type: "FINISH_RESULT" });
    return ok();
  }

  return {
    getScreen,
    getState: () => state, // للقراءة والاختبار فقط
    updateSettings,
    start,
    beginTurn,
    answer,
    useFiftyFifty,
    useSwap,
    usePass,
    finishResult,
    replaySame,
    changeSettings,
    quit,
  };
}

// ==========================================
// [القوالب (HTML)]
// ==========================================

// ==========================================
// القوالب: دوال نقية بتاخد داتا وترجع HTML.
// مفيش وصول للـ state ولا للـ DOM هنا.
// ==========================================

const ACCENTS = ["accent-lavender", "accent-violet", "accent-cyan"];

// بيمنع إدخال HTML من أسماء اللاعبين أو نصوص الأسئلة
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 1) التسجيل والإعدادات (بيتملي تلقائيًا من الإعدادات المحفوظة)
function registerPanel({ error = null, settings = DEFAULT_SETTINGS } = {}) {
  const count = settings.playerNames.length;

  const players = settings.playerNames
    .map(
      (name, i) => `
      <label class="player-row ${ACCENTS[i % ACCENTS.length]}">
        <span class="player-name">اللاعب ${i + 1}</span>
        <input name="player" type="text" required maxlength="20" value="${escapeHtml(name)}" placeholder="اكتب الاسم" />
      </label>`
    )
    .join("");

  const categories = Object.entries(CATEGORY_LABELS)
    .map(
      ([value, label], i) => `
      <label class="category accent-cyan" for="category-${i + 1}">
        <input id="category-${i + 1}" type="radio" name="category" value="${value}"${value === settings.category ? " checked" : ""} />
        <span class="category-name">${escapeHtml(label)}</span>
      </label>`
    )
    .join("");

  const difficulties = DIFFICULTIES.map(
    ({ value, label }, i) => `
      <label class="category accent-lavender" for="difficulty-${i + 1}">
        <input id="difficulty-${i + 1}" type="radio" name="difficulty" value="${value}"${value === settings.difficulty ? " checked" : ""} />
        <span class="category-name">${escapeHtml(label)}</span>
      </label>`
  ).join("");

  return `
<section id="world-players" class="screen home">
  <h1 class="intro">يللا تحدي !</h1>
  <div class="panel">
    <form id="start-form" class="categories" autocomplete="off">
      ${players}
      <div class="players-controls">
        <button class="btn-small" type="button" data-action="add-player"${count >= MAX_PLAYERS ? " disabled" : ""}>＋ لاعب</button>
        <button class="btn-small" type="button" data-action="remove-player"${count <= MIN_PLAYERS ? " disabled" : ""}>－ لاعب</button>
      </div>

      ${categories}
      ${difficulties}

      <label class="player-row accent-violet">
        <span class="player-name">أسئلة لكل لاعب</span>
        <input name="questionsPerPlayer" type="number" min="1" max="${MAX_QUESTIONS_PER_PLAYER}" value="${settings.questionsPerPlayer}" required />
      </label>

      ${error ? `<p class="form-error" role="alert">${escapeHtml(error)}</p>` : ""}
      <button class="btn-submit" type="submit">إبدا 🔥</button>
    </form>
    <p class="note">${count} لاعبين · ${settings.questionsPerPlayer} أسئلة لكل واحد · عقوبة للخسران</p>
  </div>
</section>`.trim();
}

// 2) الترحيب بصاحب الدور
function welcomePlayerPanel(playerObj = {}) {
  const details = playerObj && typeof playerObj === "object" ? playerObj : {};
  const player = details.player || details;
  const number = details.number ?? 1;
  const total = details.total ?? number;
  const eyebrow = details.eyebrow ?? "الدور الحالي";
  const welcomeLine = details.welcomeLine ?? `دور ${player.name || "اللاعب"} دلوقتي`;

  return `
<section id="player-welcome" class="screen">
  <div class="panel narrow center accent-lavender">
    <span class="eyebrow">${escapeHtml(eyebrow)}</span>
    <h1>أهلاً يا ${escapeHtml(player.name)}، جاهز يا بطل؟</h1>
    <p>
      ${escapeHtml(welcomeLine)}<br />
      سؤالك رقم ${number} من ${total}، 4 اختيارات، ركز وماتبوظهاش.
    </p>
    <button class="btn-submit" type="button" data-action="start-turn">أنا جاهز</button>
  </div>
</section>`.trim();
}

// 3) السؤال
function questionView({
  question,
  playerName,
  categoryName,
  number,
  total,
  hidden,
  timeLeft,
  helps,
  passTargets,
}) {
  const progress = Array.from({ length: total }, (_, idx) => {
    const step = idx + 1;
    const cls = step < number ? "done" : step === number ? "current" : "";
    return `<span${cls ? ` class="${cls}"` : ""}></span>`;
  }).join("");

  const options = (question.options || [])
    .map((opt, i) => {
      const isHidden = hidden.includes(i);
      return `
          <div class="option${isHidden ? " is-hidden" : ""}">
            <input class="answer-input" type="radio" name="answer" id="answer-${i}" value="${i}"${isHidden ? " disabled" : ""} />
            <label class="answer" for="answer-${i}"><span class="letter">${OPTION_LETTERS[i] ?? i + 1}</span><span>${escapeHtml(opt)}</span></label>
          </div>`;
    })
    .join("");

  const passOptions = passTargets
    .map((p) => `<option value="${p.index}">${escapeHtml(p.name)}</option>`)
    .join("");

  const helpBtn = (action, label, enabled) =>
    `<button class="help-btn" type="button" data-action="${action}"${enabled ? "" : " disabled"}>${label}</button>`;

  return `
<section class="screen">
  <section class="panel narrow quiz">
    <div class="quiz-top">
      <span class="quiz-category">${escapeHtml(categoryName)}</span>
      <span>سؤال ${number} / ${total}</span>
      <span class="quiz-timer" id="timer">${timeLeft ?? ""}</span>
    </div>
    <div class="progress" aria-label="سؤال ${number} من ${total}">${progress}</div>
    <div class="player-turn">دور <strong>${escapeHtml(playerName)}</strong> · ركز يا بطل</div>
    <form class="question-form" autocomplete="off">
      <fieldset>
        <legend>${escapeHtml(question.text || question.question || "")}</legend>
        <div class="options">${options}
        </div>
      </fieldset>
    </form>
    <div class="helps">
      ${helpBtn("help-fifty", "50 / 50", helps.fifty)}
      ${helpBtn("help-swap", "بدّل السؤال", helps.swap)}
      <select id="pass-target" class="pass-target" aria-label="حوّل السؤال للاعب"${helps.pass ? "" : " disabled"}>${passOptions}</select>
      ${helpBtn("help-pass", "حوّل", helps.pass)}
    </div>
  </section>
</section>`.trim();
}

// يختار سؤالًا عشوائيًا من فئة ومستوى محددين ويرجع بياناته وقالب HTML.
function buildQuestionScreen(category, level, questionsByCatLevel, random = Math.random) {
  const pool = getPool(questionsByCatLevel, category, level);
  if (pool.length === 0) {
    return No("مفيش أسئلة متاحة للكاتيجوري والليفل دول");
  }

  const index = Math.floor(random() * pool.length);
  const question = pool[index];
  const html = questionView({
    question,
    playerName: "",
    categoryName: CATEGORY_LABELS[category] || category,
    number: index + 1,
    total: pool.length,
    hidden: [],
    timeLeft: null,
    helps: { fifty: false, swap: false, pass: false },
    passTargets: [],
  });

  return Yes({ index, question, html });
}
// 4) النتيجة والعقوبة
function punishmentPanel(customPunishment = {}) {
  const resultData = customPunishment && typeof customPunishment === "object" && !Array.isArray(customPunishment)
    ? customPunishment
    : { punishment: customPunishment };
  const { ranking = [], losers = [], isDraw = false, punishment } = resultData;
  const scoreboard = ranking
    .map(
      (p) => `
        <li><span class="rank">${p.rank}</span> <span class="name">${escapeHtml(p.name)}</span> <span class="points">${p.points}</span></li>`
    )
    .join("");

  const punishmentText =
    typeof punishment === "string"
      ? punishment
      : punishment?.text || punishment?.title || "مفيش عقوبة متسجلة، كفاية الخسارة";

  const verdict = isDraw
    ? `<h1>تعادل بين الكل!</h1><p>محدش خسر المرة دي</p>`
    : `<h1>الخسران هو<br /><span>${escapeHtml(losers.join(" و "))}</span></h1>
    <div class="dare">
      <span class="overline">العقوبة</span>
      <p>${escapeHtml(punishmentText)}</p>
    </div>`;

  return `
<section id="punishment-screen" class="screen">
  <section class="panel narrow center dare-page">
    <span class="eyebrow">النتيجة طلعت</span>
    ${verdict}
    <ol class="scoreboard">${scoreboard}
    </ol>
    <button class="btn-submit" type="button" data-action="result-ok">تمام</button>
  </section>
</section>`.trim();
}

// 5) تلعبوا تاني؟ (الإعدادات محفوظة)
function playAgainPanel({ summary } = {}) {
  const summaryHtml = summary
    ? `<p class="note">
        ${escapeHtml(summary.playerNames.join(" · "))}<br />
        ${escapeHtml(summary.categoryName)} · ${escapeHtml(summary.difficultyLabel)} · ${summary.questionsPerPlayer} أسئلة لكل لاعب
      </p>`
    : "";

  return `
<section id="play-again-screen" class="screen">
  <section class="panel narrow center">
    <h1>عايزين تلعبوا تاني؟</h1>
    ${summaryHtml}

    <div class="winner-links">
      <button class="btn-submit" type="button" data-action="replay-same">نفس اللاعبين والإعدادات</button>
      <button class="btn-submit" type="button" data-action="change-settings">غيّر الإعدادات</button>
      <button class="btn-submit" type="button" data-action="quit">خروج</button>
    </div>
  </section>
</section>`.trim();
}

// 6) الختام
function byeView() {
  return `
<section class="screen">
  <section class="panel narrow center">
    <h1>خلص التحدي، نورتوا يا أبطال</h1>
    <button class="btn-submit" type="button" data-action="change-settings">ابدأ من جديد</button>
  </section>
</section>`.trim();
}

// ربط نوع الشاشة (screen.type) بالقالب بتاعها
const views = {
  register: registerPanel,
  welcome: welcomePlayerPanel,
  question: questionView,
  result: punishmentPanel,
  playAgain: playAgainPanel,
  bye: byeView,
};

// ==========================================
// [الواجهة (DOM)]: بتربط اللعبة بالصفحة فقط
// ==========================================

function bootstrap() {
  const app = document.querySelector("#app");

  function getLocalStorage() {
    try {
      return window.localStorage;
    } catch {
      return null; // التخزين مقفول: اللعبة تشتغل من غير حفظ
    }
  }

  function render(screen) {
    app.innerHTML = views[screen.type](screen);
  }

  const game = createGame({
    data: { questionsByCatLevel, reserve },
    storage: createStorage(getLocalStorage()),
    onChange: render,
    onTick: (seconds) => {
      const el = document.querySelector("#timer");
      if (el) el.textContent = seconds;
    },
  });

  // بيقرا الفورم الحالي (عشان إضافة/حذف لاعب ماتمسحش اللي اتكتب)
  function readForm() {
    const form = app.querySelector("#start-form");
    if (!form) return null;

    const data = new FormData(form);
    return {
      playerNames: data.getAll("player"),
      category: data.get("category"),
      difficulty: data.get("difficulty"),
      questionsPerPlayer: data.get("questionsPerPlayer"),
    };
  }

  app.addEventListener("submit", (e) => {
    if (e.target.id !== "start-form") return;
    e.preventDefault();
    game.start(readForm());
  });

  const actions = {
    "add-player": () => {
      const s = readForm();
      s.playerNames.push("");
      game.updateSettings(s);
    },
    "remove-player": () => {
      const s = readForm();
      s.playerNames.pop();
      game.updateSettings(s);
    },
    "start-turn": () => game.beginTurn(),
    "help-fifty": () => game.useFiftyFifty(),
    "help-swap": () => game.useSwap(),
    "help-pass": () => game.usePass(app.querySelector("#pass-target")?.value),
    "result-ok": () => game.finishResult(),
    "replay-same": () => game.replaySame(),
    "change-settings": () => game.changeSettings(),
    quit: () => game.quit(),
  };

  app.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (btn) actions[btn.dataset.action]?.();
  });

  app.addEventListener("change", (e) => {
    if (e.target.matches(".answer-input")) {
      game.answer(e.target.value);
    }
  });

  render(game.getScreen());
}

if (typeof document !== "undefined") bootstrap();

// للاختبار من برّه المتصفح
export { createGame, createReducer, createStorage, registerPanel, welcomePlayerPanel, buildQuestionScreen, punishmentPanel, playAgainPanel, Yes, No };