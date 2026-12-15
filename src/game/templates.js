const LETTERS = ["أ", "ب", "ج", "د"];

export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;

export const PLAYER_ORDINALS = [
  "الأول",
  "الثاني",
  "الثالث",
  "الرابع",
  "الخامس",
  "السادس",
  "السابع",
  "الثامن",
];

const CATEGORIES = [
  { id: "category-1", value: "general", label: "ثقافة عامة" },
  { id: "category-2", value: "geography", label: "جغرافيا" },
  { id: "category-3", value: "history", label: "تاريخ" },
  { id: "category-4", value: "places", label: "أماكن" },
  { id: "category-5", value: "soccer", label: "كرة قدم" },
];

const DIFFICULTIES = [
  { id: "difficulty-1", value: "easy", label: "سهل 😎" },
  { id: "difficulty-2", value: "medium", label: "متوسط 🤔" },
  { id: "difficulty-3", value: "hard", label: "صعب 🔥" },
];

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function playerRowTemplate(index, value = "") {
  const ordinal = PLAYER_ORDINALS[index] ?? `#${index + 1}`;
  const inputId = `player-input-${index + 1}`;
  const colorIdx = index % MAX_PLAYERS;
  const removeBtnHTML =
    index >= MIN_PLAYERS
      ? `
        <button
          class="btn-remove-player"
          type="button"
          data-action="remove-player"
          aria-label="حذف اللاعب ${ordinal}"
          title="حذف اللاعب"
        >×</button>`
      : "";

  return `
        <div class="player-row" data-player-color="${colorIdx}">
          <div class="player-field">
            <label class="player-name" for="${inputId}">
              <span class="player-dot" aria-hidden="true"></span>
              <span>اللاعب ${ordinal}</span>
            </label>
            <input
              id="${inputId}"
              name="player"
              type="text"
              maxlength="24"
              placeholder="اكتب اسم اللاعب ${ordinal}"
              value="${esc(value)}"
            />
          </div>${removeBtnHTML}
        </div>`;
}

export function homeTemplate({
  players = ["", ""],
  category = "",
  difficulty = "medium",
  hasSavedMatch = false,
} = {}) {
  const normalizedPlayers =
    Array.isArray(players) && players.length >= MIN_PLAYERS
      ? players.slice(0, MAX_PLAYERS)
      : ["", ""];

  const resumeHTML = hasSavedMatch
    ? `
    <div class="resume-banner">
      <p class="resume-text">عندكم جولة لسه ما خلصتش</p>
      <div class="resume-actions">
        <button class="btn-submit" type="button" data-action="resume-match">كمل الجولة</button>
        <button class="btn-ghost" type="button" data-action="discard-match">ابدأ جديد</button>
      </div>
    </div>`
    : "";

  const playersHTML = normalizedPlayers
    .map((name, idx) => playerRowTemplate(idx, name))
    .join("");

  const categoriesHTML = CATEGORIES.map(
    (c) => `
          <label class="choice-card accent-cyan" for="${c.id}">
            <input class="sr-only" id="${c.id}" type="radio" name="category" value="${c.value}"${category === c.value ? " checked" : ""} />
            <span class="choice-label">${c.label}</span>
          </label>`
  ).join("");

  const difficultiesHTML = DIFFICULTIES.map(
    (d) => `
          <label class="choice-card accent-violet" for="${d.id}">
            <input class="sr-only" id="${d.id}" type="radio" name="difficulty" value="${d.value}"${difficulty === d.value ? " checked" : ""} />
            <span class="choice-label">${d.label}</span>
          </label>`
  ).join("");

  const atMax = normalizedPlayers.length >= MAX_PLAYERS;

  return `
<section id="home" class="screen home">
  <h1 class="intro" data-autofocus tabindex="-1">يللا تحدي !</h1>
  <div class="panel" data-phase="home">${resumeHTML}
    <form id="start-form" class="setup-form" autocomplete="off" novalidate>
      <div class="players-section">
        <div class="players-header">
          <span class="players-title">اللاعبين</span>
          <span class="players-count" aria-live="polite">${normalizedPlayers.length} / ${MAX_PLAYERS}</span>
        </div>
        <div class="players-grid">${playersHTML}
        </div>
        <button
          class="btn-add-player"
          type="button"
          data-action="add-player"${atMax ? " disabled" : ""}
        >+ إضافة لاعب</button>
      </div>

      <fieldset class="picker-group" data-field="category" tabindex="-1">
        <legend class="picker-legend">اختار الموضوع</legend>
        <div class="category-grid">${categoriesHTML}
        </div>
      </fieldset>

      <fieldset class="picker-group" data-field="difficulty" tabindex="-1">
        <legend class="picker-legend">مستوى الصعوبة</legend>
        <div class="difficulty-grid">${difficultiesHTML}
        </div>
      </fieldset>

      <p class="form-error" role="alert" hidden></p>

      <button class="btn-submit" type="submit">ابدأ التحدي 🔥</button>
    </form>
    <p class="note">من 2 إلى 8 لاعبين · 6 جولات رايح جاي · 3 وسائل مساعدة · عقوبة لأقل نقاط</p>
  </div>
</section>`;
}

export function welcomeTemplate({
  players,
  categoryName,
  difficultyLabel,
  questionsPerPlayer,
}) {
  const chipsHTML = players
    .map(
      (name, idx) => `
      <span class="player-chip" data-player-color="${idx % MAX_PLAYERS}">
        <span class="player-dot" aria-hidden="true"></span>
        <span>${esc(name)}</span>
      </span>`
    )
    .join("");

  return `
<section class="screen">
  <div class="panel narrow center" data-phase="welcome">
    <span class="eyebrow">جاهزين للقعدة؟</span>
    <h1 data-autofocus tabindex="-1">أهلاً بكم في <span>فوازير</span>!</h1>
    <p class="match-meta">${esc(categoryName)} · ${esc(difficultyLabel)} · ${players.length} لاعبين</p>
    <div class="players-chips" aria-label="اللاعبين المشاركين">${chipsHTML}
    </div>
    <ul class="rules-summary">
      <li class="rule-item">
        <span class="rule-icon" aria-hidden="true">🔁</span>
        <span class="rule-text"><strong>لعب رايح جاي:</strong> ${questionsPerPlayer} جولات، لكل لاعب سؤال في كل جولة بدون شاشات انتظار.</span>
      </li>
      <li class="rule-item">
        <span class="rule-icon" aria-hidden="true">🃏</span>
        <span class="rule-text"><strong>3 وسائل مساعدة لكل لاعب:</strong> حذف إجابتين (50:50)، تغيير سؤال، ورمي السؤال لحد تاني (صح +1 / غلط -1).</span>
      </li>
      <li class="rule-item">
        <span class="rule-icon" aria-hidden="true">🎲</span>
        <span class="rule-text"><strong>النتيجة في الآخر:</strong> أقل مجموع نقاط عليه العقوبة، وفي حالة التعادل جولة فاصلة من سؤالين.</span>
      </li>
    </ul>
    <button class="btn-submit" type="button" data-action="start-match">ابدأ الجولة الأولى 🔥</button>
  </div>
</section>`;
}

export function questionTemplate({
  players,
  turn,
  answeringPlayer,
  passedFrom = null,
  round,
  totalRounds,
  categoryName,
  question,
  options,
  eliminated = [],
  lifelines = { fiftyFifty: false, swapQuestion: false, passQuestion: false },
  showingPassPicker = false,
  isTieBreaker = false,
  tieBreakerCandidates = null,
  nextPlayerName = "",
}) {
  const activeIndices =
    isTieBreaker && Array.isArray(tieBreakerCandidates) && tieBreakerCandidates.length > 0
      ? tieBreakerCandidates
      : players.map((_, idx) => idx);

  const pillsHTML = activeIndices
    .map((idx) => {
      const isActive = idx === answeringPlayer;
      return `
        <span class="turn-pill${isActive ? " is-active" : ""}" data-player-color="${idx % MAX_PLAYERS}"${isActive ? ' aria-current="step"' : ""}>
          <span class="player-dot" aria-hidden="true"></span>
          <span>${esc(players[idx])}</span>
        </span>`;
    })
    .join("");

  let resolvedNext = nextPlayerName;
  if (!resolvedNext && !isTieBreaker) {
    if (passedFrom !== null) {
      resolvedNext = players[turn] ?? "";
    } else if (!(round === totalRounds - 1 && turn === players.length - 1)) {
      resolvedNext = players[(turn + 1) % players.length] ?? "";
    }
  }

  const nextLineHTML = resolvedNext
    ? `<p class="turn-next">التالي: <strong>${esc(resolvedNext)}</strong></p>`
    : `<p class="turn-next"><strong>${isTieBreaker ? "آخر سؤال في الجولة الفاصلة" : "آخر سؤال في الجولة"}</strong></p>`;

  const roundNumber = round + 1;
  const counterLabel = isTieBreaker
    ? `جولة فاصلة ${roundNumber} / ${totalRounds}`
    : `الجولة ${roundNumber} / ${totalRounds}`;

  const tieBreakerBadgeHTML = isTieBreaker
    ? `<span class="tiebreaker-badge">⚡ جولة فاصلة</span>`
    : "";

  const progress = Array.from(
    { length: totalRounds },
    (_, i) => `<span${i < roundNumber ? ' class="filled"' : ""}></span>`
  ).join("");

  const passBannerHTML =
    passedFrom !== null
      ? `
    <div class="pass-banner" role="status">
      <span>🎯 سؤال محوّل من ${esc(players[passedFrom])} إلى ${esc(players[answeringPlayer])}</span>
      <span class="pass-banner-rule">صح +1 · غلط -1</span>
    </div>`
      : "";

  const lifelinesLocked = isTieBreaker || passedFrom !== null;
  const fiftyUsed = !lifelines?.fiftyFifty;
  const swapUsed = !lifelines?.swapQuestion;
  const passUsed = !lifelines?.passQuestion;

  const fiftyDisabled = lifelinesLocked || fiftyUsed || eliminated.length > 0;
  const swapDisabled = lifelinesLocked || swapUsed;
  const passDisabled = lifelinesLocked || passUsed;

  const passPickerHTML =
    showingPassPicker && !passDisabled
      ? `
    <div class="pass-picker" role="region" aria-label="اختيار اللاعب لتحويل السؤال">
      <p class="pass-picker-title">اختار اللاعب اللي هترميهاله:</p>
      <div class="pass-targets">
        ${players
          .map((name, idx) =>
            idx === turn
              ? ""
              : `<button
                  class="pass-target-btn"
                  type="button"
                  data-action="pass-target"
                  data-target-index="${idx}"
                  data-player-color="${idx % MAX_PLAYERS}"
                >
                  <span class="player-dot" aria-hidden="true"></span>
                  <span>${esc(name)}</span>
                </button>`
          )
          .join("")}
      </div>
      <button class="pass-cancel-btn" type="button" data-action="pass-cancel">إلغاء</button>
    </div>`
      : "";

  const stackedOptions = options.some((opt) => String(opt).length > 45);
  const optionsHTML = options
    .map((opt, i) => {
      const isEliminated = eliminated.includes(i);
      return `
      <button
        class="answer${isEliminated ? " is-eliminated" : ""}"
        type="button"
        data-action="answer"
        data-index="${i}"${isEliminated ? " disabled" : ""}
      >
        <span class="letter" aria-hidden="true">${LETTERS[i]}</span>
        <span class="answer-text">${esc(opt)}</span>
      </button>`;
    })
    .join("");

  return `
<section class="screen">
  <div class="panel narrow quiz" data-phase="quiz" data-player-color="${answeringPlayer % MAX_PLAYERS}">
    <div class="turn-strip">
      <div class="turn-pills" aria-label="ترتيب الأدوار">${pillsHTML}
      </div>
      ${nextLineHTML}
    </div>

    <div class="quiz-top">
      <span class="quiz-category">${esc(categoryName)}</span>
      ${tieBreakerBadgeHTML}
      <span class="quiz-counter">${counterLabel}</span>
    </div>

    <div
      class="progress-track"
      role="progressbar"
      aria-valuemin="1"
      aria-valuemax="${totalRounds}"
      aria-valuenow="${roundNumber}"
      aria-label="${counterLabel}"
    >${progress}</div>

    ${passBannerHTML}

    <h2 class="question-text" data-autofocus tabindex="-1">${esc(question)}</h2>

    <div class="lifelines-bar" role="group" aria-label="وسائل المساعدة">
      <button
        class="lifeline-btn${fiftyUsed ? " is-used" : ""}"
        type="button"
        data-action="lifeline-5050"${fiftyDisabled ? " disabled" : ""}
      >
        <span class="lifeline-icon" aria-hidden="true">50:50</span>
        <span class="lifeline-label">حذف إجابتين</span>
      </button>
      <button
        class="lifeline-btn${swapUsed ? " is-used" : ""}"
        type="button"
        data-action="lifeline-swap"${swapDisabled ? " disabled" : ""}
      >
        <span class="lifeline-icon" aria-hidden="true">🔄</span>
        <span class="lifeline-label">تغيير سؤال</span>
      </button>
      <button
        class="lifeline-btn${passUsed ? " is-used" : ""}${showingPassPicker ? " is-active" : ""}"
        type="button"
        data-action="lifeline-pass"
        aria-expanded="${showingPassPicker ? "true" : "false"}"${passDisabled ? " disabled" : ""}
      >
        <span class="lifeline-icon" aria-hidden="true">🎯</span>
        <span class="lifeline-label">لحد تاني</span>
      </button>
    </div>

    ${passPickerHTML}

    <div class="options${stackedOptions ? " options--stacked" : ""}" role="group" aria-label="اختيارات الإجابة">${optionsHTML}
    </div>
  </div>
</section>`;
}

export function tieBreakerIntroTemplate({ players, candidates }) {
  const chipsHTML = candidates
    .map(
      (idx) => `
      <span class="player-chip" data-player-color="${idx % MAX_PLAYERS}">
        <span class="player-dot" aria-hidden="true"></span>
        <span>${esc(players[idx])}</span>
      </span>`
    )
    .join("");

  return `
<section class="screen">
  <div class="panel narrow center" data-phase="tiebreaker-intro">
    <span class="eyebrow">⚡ جولة فاصلة — سؤالين لكل لاعب</span>
    <h1 data-autofocus tabindex="-1">في تعادل على <span>أقل نقاط</span>!</h1>
    <div class="tied-players-chips" aria-label="اللاعبين المتعادلين">${chipsHTML}
    </div>
    <p class="tiebreaker-copy">كل لاعب من المتعادلين هياخد سؤالين إضافيين بدون وسائل مساعدة. ولو استمر التعادل، العقوبة هتكون مشتركة!</p>
    <button class="btn-submit" type="button" data-action="start-tiebreaker">ابدأ الجولة الفاصلة ⚡</button>
  </div>
</section>`;
}

export function resultTemplate({
  players,
  scores,
  tieBreaker = null,
  losers = [],
  punishment = "",
  history = [],
}) {
  const losersSet = new Set(losers);
  const tbScores = tieBreaker?.scores ?? null;

  const ranked = players
    .map((name, idx) => ({
      idx,
      name,
      score: scores[idx] ?? 0,
      tbScore:
        tbScores && Object.hasOwn(tbScores, idx) ? tbScores[idx] : null,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.tbScore !== null && b.tbScore !== null && b.tbScore !== a.tbScore) {
        return b.tbScore - a.tbScore;
      }
      return a.idx - b.idx;
    });

  const topEntry = ranked[0];
  const isTopWinner = (entry) => {
    if (losersSet.has(entry.idx)) return false;
    if (entry.score !== topEntry.score) return false;
    if (
      topEntry.tbScore !== null &&
      entry.tbScore !== null &&
      entry.tbScore !== topEntry.tbScore
    ) {
      return false;
    }
    return true;
  };

  const loserNames = losers.map((idx) => esc(players[idx]));
  const headingHTML =
    losers.length > 1
      ? `<h1 data-autofocus tabindex="-1">تعادل في الفاصلة — <span>عقوبة مشتركة</span>!</h1>`
      : `<h1 data-autofocus tabindex="-1">الخسران هو <span>${loserNames[0] ?? ""}</span></h1>`;

  const dareOverline =
    losers.length > 1
      ? `عقوبة مشتركة على: ${loserNames.join(" و ")}`
      : `العقوبة على ${loserNames[0] ?? ""}`;

  const leaderboardHTML = ranked
    .map((entry, position) => {
      const winner = isTopWinner(entry);
      const loser = losersSet.has(entry.idx);
      const rankMark = winner ? "👑" : `${position + 1}`;
      const subHTML =
        entry.tbScore !== null
          ? `<span class="score-sub">الفاصلة: ${entry.tbScore} / 2</span>`
          : "";

      return `
      <div
        class="score-row${winner ? " is-winner" : ""}${loser ? " is-loser" : ""}"
        data-player-color="${entry.idx % MAX_PLAYERS}"
      >
        <span class="score-rank" aria-label="المركز ${position + 1}">${rankMark}</span>
        <span class="player-dot" aria-hidden="true"></span>
        <div class="score-info">
          <span class="score-name">${esc(entry.name)}</span>
          ${subHTML}
        </div>
        <strong class="score-value">${entry.score} <small>/ 6</small></strong>
      </div>`;
    })
    .join("");

  const reviewGroupsHTML = players
    .map((playerName, playerIdx) => {
      const entries = history.filter((item) => item.playerIndex === playerIdx);
      if (entries.length === 0) return "";

      const itemsHTML = entries
        .map((item, idx) => {
          const isCorrect = item.chosenIdx === item.correctIdx;
          const chosenText = item.options?.[item.chosenIdx] ?? "—";
          const correctText = item.options?.[item.correctIdx] ?? "—";

          let tagHTML = "";
          if (item.isTieBreaker) {
            tagHTML = `<span class="review-tag">جولة فاصلة</span>`;
          } else if (item.passedFrom !== null && item.passedFrom !== undefined) {
            tagHTML = `<span class="review-tag">محوّل من ${esc(players[item.passedFrom])}</span>`;
          }

          return `
            <li class="review-item ${isCorrect ? "is-correct" : "is-wrong"}">
              <p class="review-q">${idx + 1}. ${esc(item.question)}</p>
              <p class="review-a">
                <span class="review-badge">${isCorrect ? "صح ✓" : "غلط ✗"}</span>
                ${tagHTML}
                <span class="review-chosen">الإجابة: ${esc(chosenText)}</span>
                ${!isCorrect ? `<span class="review-correct">الصح: ${esc(correctText)}</span>` : ""}
              </p>
            </li>`;
        })
        .join("");

      return `
        <div class="review-group" data-player-color="${playerIdx % MAX_PLAYERS}">
          <h3 class="review-group-title">
            <span class="player-dot" aria-hidden="true"></span>
            <span>${esc(playerName)} (${scores[playerIdx] ?? 0} / 6)</span>
          </h3>
          <ol class="review-list">${itemsHTML}
          </ol>
        </div>`;
    })
    .join("");

  return `
<section class="screen">
  <div class="panel narrow center result-page" data-phase="result">
    <span class="eyebrow">النتيجة طلعت</span>
    ${headingHTML}
    <div class="leaderboard" aria-label="ترتيب اللاعبين">${leaderboardHTML}
    </div>
    <div class="dare-card">
      <span class="overline">${dareOverline}</span>
      <p class="dare-text">${esc(punishment)}</p>
      <button class="btn-reroll" type="button" data-action="reroll-dare">عقوبة تانية 🎲</button>
    </div>
    <details class="review-box">
      <summary class="review-summary">راجع أسئلة الجولة (${history.length} سؤال)</summary>
      <div class="review-groups">${reviewGroupsHTML}
      </div>
    </details>
    <div class="result-actions">
      <button class="btn-submit" type="button" data-action="rematch-same">جولة كمان بنفس اللاعبين 🔥</button>
      <button class="btn-secondary" type="button" data-action="rematch-new">تغيير اللاعبين</button>
      <button class="btn-ghost" type="button" data-action="exit-game">كفاية كده النهاردة</button>
    </div>
  </div>
</section>`;
}

export function byeTemplate() {
  return `
<section class="screen">
  <div class="panel narrow center" data-phase="bye">
    <h1 data-autofocus tabindex="-1">خلص التحدي، نورتوا القعدة 👋</h1>
    <p class="bye-copy">نشوفكم في تحدي تاني.</p>
    <button class="btn-submit" type="button" data-action="go-home">ابدأ تحدي جديد</button>
  </div>
</section>`;
}
