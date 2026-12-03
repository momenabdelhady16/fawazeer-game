// basic vars
const pointsCorrect = 10;
const pointsIncorrect = -5;
const pointhardquestion = 20;
const timeQuesrion = 50;

// main object in a game
const state = {
  players: [],
  questions: [],
  resarev: [],
  punshmients: [],
  yourturn: 0,
  respondindex: 0,
  questionIndex: 0,
  ispassed: false,
  hiddenoptions: [],
  timeleft: 0,
  timerId: null,
};

function randomItem(list) {
  const randomIndex = Math.floor(Math.random() * list.length);
  return list[randomIndex];
}

const Yes = (data) => Object.assign({ ok: true }, data);
const No = (reason) => ({ ok: false, reason: reason });

function createPlayer(name, index) {
  return {
    id: index + 1,
    name: name,
    points: 0,
    used5050: false,
    usedswap: false,
    usedpass: false,
  };
}

function stoptimer() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

// when time end deplation your points
function handleTimeUp() {
  const player = getResponder();
  if (player) {
    player.points += pointsIncorrect;
  }
  nextTurn();
}

function starttime(seconds, onTick, onTimeUp) {
  stoptimer();

  let totalSeconds = timeQuesrion;
  if (Number.isInteger(seconds) && seconds > 0) {
    totalSeconds = seconds;
  }

  state.timeleft = totalSeconds;

  if (typeof onTick === "function") {
    onTick(state.timeleft);
  }

  state.timerId = setInterval(() => {
    state.timeleft -= 1;

    if (typeof onTick === "function") {
      onTick(state.timeleft);
    }

    if (state.timeleft <= 0) {
      stoptimer();
      if (typeof onTimeUp === "function") {
        onTimeUp();
      }
    }
  }, 1000);

  return Yes({ timeLeft: state.timeleft });
}

// begin game
function startGame(playerNames, questions, resarev, punshmients) {
  if (playerNames.length < 2) {
    return No("لازم علي الاقل اتنين يعم و ابقا اقراء كويس المره الجيه");
  }
  if (questions.length === 0) {
    return No("لازم علي الاقل سؤال واحد لبدء اللعبة");
  }

  state.players = playerNames.map(createPlayer);
  state.questions = [...questions];
  state.resarev = resarev || [];
  state.punshmients = punshmients || [];

  state.yourturn = 0;
  state.respondindex = 0;
  state.questionIndex = 0;
  state.ispassed = false;
  state.hiddenoptions = [];

  starttime(timeQuesrion, null, handleTimeUp);
  return Yes({ message: "تم بدء اللعبة بنجاح" });
}

// check the game state
const isGameOver = () => state.questionIndex >= state.questions.length;
const getQuestion = () => state.questions[state.questionIndex] || null;
const getTurnOwner = () => state.players[state.yourturn];
const getResponder = () => state.players[state.respondindex];

const isValidOption = (question, i) =>
  Number.isInteger(i) &&
  i >= 0 &&
  i < question.options.length &&
  !state.hiddenoptions.includes(i);

// function calculate points
function clacpoints(isCorrect, HardQuestion) {
  if (isCorrect) {
    if (HardQuestion) {
      return pointhardquestion;
    }
    return pointsCorrect;
  }

  if (state.ispassed) {
    return pointsIncorrect;
  }

  return 0;
}

// next turn
function nextTurn() {
  stoptimer();
  state.questionIndex++;
  state.ispassed = false;
  state.hiddenoptions = [];
  state.yourturn = (state.yourturn + 1) % state.players.length;
  state.respondindex = state.yourturn;

  if (!isGameOver()) {
    starttime(timeQuesrion, null, handleTimeUp);
  }
}

// check the answer
function answer(choice) {
  const question = getQuestion();
  if (!question) {
    stoptimer();
    return No("خلاص كده شفلك حته اقعد فيها");
  }
  if (!isValidOption(question, choice)) {
    return No("معلش خرها في غيرها");
  }

  stoptimer();

  const isCorrect = choice === question.correctIndex;
  const addedPoints = clacpoints(isCorrect, question.isHard);
  const player = getResponder();

  player.points += addedPoints;

  const result = Yes({
    playerId: player.id,
    isCorrect: isCorrect,
    delta: addedPoints,
    points: player.points,
    correctIndex: question.correctIndex,
  });

  nextTurn();
  return result;
}

// help method

function canUseHelp(usedFlag) {
  if (isGameOver()) {
    return No("اللعبة خلصت خلاص");
  }
  if (state.ispassed) {
    return No("السؤال اتحول بالفعل مينفعش تستخدم مساعدة");
  }
  if (getTurnOwner()[usedFlag]) {
    return No("إنت استخدمت المساعدة دي قبل كده");
  }
  return Yes();
}

// 1. 50to50
function useFiftyFifty() {
  const check = canUseHelp("used5050");
  if (!check.ok) return check;

  const question = getQuestion();
  const wrongIndexes = question.options
    .map((_, i) => i)
    .filter((i) => i !== question.correctIndex);

  if (wrongIndexes.length < 3) {
    return No("السؤال ده مينفعش معاه 50/50");
  }

  const first = randomItem(wrongIndexes);
  const rest = wrongIndexes.filter((i) => i !== first);
  const second = randomItem(rest);

  state.hiddenoptions = [first, second];
  getTurnOwner().used5050 = true;

  return Yes({ hidden: state.hiddenoptions });
}

// 2. Swap hledp
function useSwap() {
  const check = canUseHelp("usedswap");
  if (!check.ok) return check;

  if (state.resarev.length === 0) {
    return No("مفيش أسئلة احتياطية للتبديل");
  }

  state.questions[state.questionIndex] = state.resarev.shift();
  state.hiddenoptions = [];
  getTurnOwner().usedswap = true;

  return Yes({ question: getQuestion() });
}

// 3. turn question to another player
function usePass(targetIndex) {
  const check = canUseHelp("usedpass");
  if (!check.ok) return check;

  if (!state.players[targetIndex] || targetIndex === state.yourturn) {
    return No("مينفعش تحول السؤال للاعب ده");
  }

  state.respondindex = targetIndex;
  state.ispassed = true;
  state.hiddenoptions = [];
  getTurnOwner().usedpass = true;

  return Yes({ responder: getResponder() });
}

// final result

function getResults() {
  if (!Array.isArray(state.players) || state.players.length === 0) {
    return {
      ranking: [],
      losers: [],
      punishment: null,
    };
  }

  const ranking = [...state.players].sort((a, b) => b.points - a.points);
  const lowestPoints = ranking[ranking.length - 1].points;
  const losers = ranking.filter((p) => p.points === lowestPoints);
  const punishment =
    Array.isArray(state.punshmients) && state.punshmients.length > 0
      ? randomItem(state.punshmients)
      : null;

  return {
    ranking: ranking,
    losers: losers,
    punishment: punishment,
  };
}

const testQuestions = [
  {
    text: "ما عاصمة مصر؟",
    options: ["الإسكندرية", "القاهرة", "أسوان", "المنصورة"],
    correctIndex: 1,
    isHard: false,
  },
  {
    text: "2 + 2 كام؟",
    options: ["3", "4", "5", "6"],
    correctIndex: 1,
    isHard: true,
  },
];

const testReserve = [
  {
    text: "أسرع حيوان بري؟",
    options: ["الأسد", "الفهد", "الحصان", "الغزال"],
    correctIndex: 1,
    isHard: false,
  },
];

const testPunishments = ["قول نكتة", "اعمل 10 عدات ضغط"];

console.log(
  "بدء اللعبة:",
  startGame(["أحمد", "سارة"], testQuestions, testReserve, testPunishments)
);
console.log("50/50:", useFiftyFifty());
console.log("إجابة صح:", answer(1));
console.log("تحويل لأحمد:", usePass(0));
console.log("إجابة غلط بعد التحويل:", answer(0));
console.log("النتائج:", getResults());