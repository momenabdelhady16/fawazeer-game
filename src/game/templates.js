const LETTERS = ["أ", "ب", "ج", "د"];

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

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function homeTemplate({
  playerOne = "",
  playerTwo = "",
  category = "",
  difficulty = "medium",
  hasSavedMatch = false,
} = {}) {
  const resumeHTML = hasSavedMatch
    ? `
    <div class="resume-banner">
      <p class="resume-text">عندك جولة لسه ما خلصتش</p>
      <div class="resume-actions">
        <button class="btn-submit" type="button" data-action="resume-match">كمل الجولة</button>
        <button class="btn-ghost" type="button" data-action="discard-match">ابدأ جديد</button>
      </div>
    </div>`
    : "";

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

  return `
<section id="home" class="screen home">
  <h1 class="intro" data-autofocus tabindex="-1">يللا تحدي !</h1>
  <div class="panel" data-phase="home">${resumeHTML}
    <form id="start-form" class="setup-form" autocomplete="off" novalidate>
      <div class="players-grid">
        <label class="player-row accent-lavender">
          <span class="player-name">اللاعب الأول</span>
          <input name="playerOne" type="text" maxlength="24" placeholder="اكتب الاسم الأول" value="${esc(playerOne)}" />
        </label>
        <label class="player-row accent-cyan">
          <span class="player-name">اللاعب الثاني</span>
          <input name="playerTwo" type="text" maxlength="24" placeholder="اكتب الاسم الثاني" value="${esc(playerTwo)}" />
        </label>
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
    <p class="note">لاعبين اتنين · 6 أسئلة لكل واحد · عقوبة للخسران</p>
  </div>
</section>`;
}

export function welcomeTemplate({ turn, name, prevPlayerName }) {
  const isSecond = turn === 1;
  const turnKey = isSecond ? "p2" : "p1";
  const eyebrow = isSecond ? "الدور التاني ⚡" : "الدور الأول 🔥";
  const copy = isSecond
    ? "اللاعب الأول يبص بعيد، وجه وقت الرد. 6 أسئلة و4 اختيارات."
    : "خصمك يبص في حتة تانية بقى، دي لحظتك. 6 أسئلة و4 اختيارات.";

  const handoffHTML = isSecond
    ? `<div class="handoff-banner">خلص دور ${esc(prevPlayerName)} — ناول الموبايل لـ ${esc(name)}</div>`
    : "";

  return `
<section class="screen">
  <div class="panel narrow center" data-phase="welcome" data-turn="${turnKey}">
    ${handoffHTML}
    <span class="eyebrow">${eyebrow}</span>
    <h1 data-autofocus tabindex="-1">دورك يا <span>${esc(name)}</span></h1>
    <p class="welcome-copy">${copy}</p>
    <button class="btn-submit" type="button" data-action="start-turn">أنا جاهز</button>
    <p class="blind-cue">الضغطة بتتحسب على طول، والنتيجة بتطلع في الآخر</p>
  </div>
</section>`;
}

export function questionTemplate({
  turn,
  categoryName,
  playerName,
  number,
  total,
  question,
  options,
}) {
  const turnKey = turn === 1 ? "p2" : "p1";
  const progress = Array.from(
    { length: total },
    (_, i) => `<span${i < number ? ' class="filled"' : ""}></span>`
  ).join("");

  const optionsHTML = options
    .map(
      (opt, i) => `
      <button class="answer" type="button" data-action="answer" data-index="${i}">
        <span class="letter" aria-hidden="true">${LETTERS[i]}</span>
        <span class="answer-text">${esc(opt)}</span>
      </button>`
    )
    .join("");

  return `
<section class="screen">
  <div class="panel narrow quiz" data-phase="quiz" data-turn="${turnKey}">
    <div class="quiz-top">
      <span class="turn-badge">دور ${esc(playerName)}</span>
      <span class="quiz-category">${esc(categoryName)}</span>
      <span class="quiz-counter">سؤال ${number} / ${total}</span>
    </div>
    <div
      class="progress-track"
      role="progressbar"
      aria-valuemin="1"
      aria-valuemax="${total}"
      aria-valuenow="${number}"
      aria-label="سؤال ${number} من ${total}"
    >${progress}</div>
    <h2 class="question-text" data-autofocus tabindex="-1">${esc(question)}</h2>
    <div class="options" role="group" aria-label="اختيارات الإجابة">${optionsHTML}
    </div>
  </div>
</section>`;
}

export function resultTemplate({
  tie,
  loserName,
  winnerName,
  punishment,
  scores,
  rounds,
  players,
}) {
  const headingHTML = tie
    ? `<h1 data-autofocus tabindex="-1">تعادل! محدش هيتعاقب المرة دي 🤝</h1>`
    : `<h1 data-autofocus tabindex="-1">الخسران هو <span>${esc(loserName)}</span></h1>`;

  const scoreboardHTML = scores
    .map((entry, idx) => {
      const turnKey = idx === 0 ? "p1" : "p2";
      const isWinner = !tie && entry.name === winnerName;
      return `
      <div class="score-card${isWinner ? " is-winner" : ""}" data-turn="${turnKey}">
        <span class="score-name">${esc(entry.name)}</span>
        <strong class="score-value">${entry.score} <small>/ 6</small></strong>
      </div>`;
    })
    .join("");

  const dareHTML = tie
    ? ""
    : `
    <div class="dare-card">
      <span class="overline">العقوبة على ${esc(loserName)}</span>
      <p class="dare-text">${esc(punishment)}</p>
      <button class="btn-reroll" type="button" data-action="reroll-dare">عقوبة تانية 🎲</button>
    </div>`;

  const reviewGroupsHTML = [0, 1]
    .map((playerIdx) => {
      const turnKey = playerIdx === 0 ? "p1" : "p2";
      const playerName = players[playerIdx] ?? scores[playerIdx]?.name ?? "";
      const playerScore = scores[playerIdx]?.score ?? 0;
      const items = (rounds?.[playerIdx] ?? [])
        .map((item, qIdx) => {
          const isCorrect = item.chosenIdx === item.correctIdx;
          const chosenText = item.options?.[item.chosenIdx] ?? "—";
          const correctText = item.options?.[item.correctIdx] ?? "—";
          return `
            <li class="review-item ${isCorrect ? "is-correct" : "is-wrong"}">
              <p class="review-q">${qIdx + 1}. ${esc(item.question)}</p>
              <p class="review-a">
                <span class="review-badge">${isCorrect ? "صح ✓" : "غلط ✗"}</span>
                <span class="review-chosen">إجابتك: ${esc(chosenText)}</span>
                ${!isCorrect ? `<span class="review-correct">الصح: ${esc(correctText)}</span>` : ""}
              </p>
            </li>`;
        })
        .join("");

      return `
        <div class="review-group" data-turn="${turnKey}">
          <h3 class="review-group-title">${esc(playerName)} (${playerScore} / 6)</h3>
          <ol class="review-list">${items}
          </ol>
        </div>`;
    })
    .join("");

  return `
<section class="screen">
  <div class="panel narrow center result-page" data-phase="result">
    <span class="eyebrow">النتيجة طلعت</span>
    ${headingHTML}
    <div class="scoreboard">${scoreboardHTML}
    </div>${dareHTML}
    <details class="review-box">
      <summary class="review-summary">راجع أسئلة الجولة (12 سؤال)</summary>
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
