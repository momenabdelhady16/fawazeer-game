# Fawazeer Remake — Product Specification

## Status and authority

This document is the single source of truth for product behavior and acceptance criteria. It replaces any prior PLAN.md. The three files in tasks/ are execution checklists only; they link back here and must not introduce different product rules.

This is a remake of the existing browser project. The current code implements Quiz only; the other four modes below are new.

## Product goal

Build an Arabic right-to-left party game with a youthful Egyptian Arabic tone. It runs as a static browser app with no backend, online play, or runtime libraries. Static local serving or static hosting is allowed. The app works offline as a PWA after its static assets have been cached.

## Common rules

- Validate the player count for each mode and require names that are trimmed, non-empty, and unique without regard to letter case. Normal turn order follows entry order.
- Reject actions that are invalid in the current phase. Prevent double submissions, including double clicks.
- Use one saved match in localStorage, wrapped in a validated schemaVersion. Confirm before replacing an existing valid match. Ignore legacy sessionStorage saves.
- On refresh, restore the same phase, active content, answer option order, and remaining time. Before revealing a secret again, show the Pass the phone screen.
- If saved data is corrupt, show a notice, discard that invalid save, and allow a fresh match. If storage is unavailable, continue in memory and tell the players that save/resume is unavailable.
- Do not repeat content within a match, except The Bomb may reshuffle and reuse questions after exhausting its bank. Across matches, prefer never-used content; when that is insufficient, use the least recently used content. Block a start only when the total unique valid supply for the match is insufficient.
- Dares are selected randomly without repeats until the dare list is exhausted. rerollDare changes only the dare, never the player assigned to it. A draw between tied players gives each equal probability.
- Keep gameplay functional offline. Sound and vibration are optional enhancements where supported; provide a mute control and degrade gracefully when unavailable.
- Use no third-party runtime or test dependencies. Use Node's built-in node:test runner for automated tests.

## Modes

### 1. Quiz

**Players:** 2–8.

**Subjects:** general knowledge, geography, history, places, football, movies/questions, food, makeup. The movies/questions subject contains normal multiple-choice trivia about films, series, and plays. It is separate from the Acting title bank.

**Setup and supply:** choose one subject and one difficulty (easy, medium, hard). Require players × 9 unique valid questions in that exact subject and difficulty before starting. Never switch difficulty silently. Prioritize never-used questions, then least-recently-used ones.

**Rounds and scoring:** six rounds, one ordinary question per player per round, in entry order. Each question stores one correctAnswer and eight wrongAnswers. Show the correct answer plus three randomly selected distinct wrong answers, shuffled. A correct answer adds one point; a wrong answer adds zero. Show the correct answer after submission, then require a Next action.

**Lifelines:** each player receives one 50/50, one swap, and one pass per match. At most one lifeline may be used during a player's turn. 50/50 removes two wrong options. swap replaces the question with one of the same subject and difficulty; the removed question counts as used. A passed question keeps exactly the same question and option order. Its receiver cannot use lifelines or pass it again. A correct passed answer gives the receiver one point; a wrong answer gives no points. The passer's ordinary turn is consumed; the receiver's ordinary turn remains in its original position in the entry-order schedule. Answering a passed question does not reorder or repeat anyone's scheduled turn.

**End and tie-break:** a sole lowest scorer receives the dare. If multiple players tie for lowest, including all players, they answer two tie-break questions each, without lifelines. Ask all tied players the first question in entry order, then all tied players the second question in entry order. Score tie-break points separately. If there is still a tie for lowest tie-break score, draw one dare recipient uniformly from those players; otherwise the unique lowest tie-break scorer gets the dare.

**Rematch:** reset scores and lifelines, preserve content history, re-check supply.

### 2. Under Pressure

**Players:** 2–8. Select one category for the entire match: football, films, places/landmarks, countries, food, or animals. There are no selectable difficulty levels; prompts should range from easy to medium.

**Challenge count and bidding:** run players × 2 challenges. Each player opens the bidding exactly twice, in entry order. The opener bids at least one. Other players raise the bid or withdraw. A bid cannot exceed that prompt's maxCount. The last active bidder performs; store the winning player and bid, then show the prompt, counter, and timer.

**Performance:** the player immediately after the performer in entry order is the judge. The judge uses +1 and -1 to adjust the challenge counter only; these controls do not directly change any player's score. Wrong and repeated items do not count. The time limit is 10 + 5 × bid seconds. Reaching the bid gives the performer one point. If time expires first, every other player gets one point. The judge's count correction can undo a mistap. After all challenges, the lowest scorer receives a dare; tied lowest players draw one recipient with equal chances.

### 3. The Bomb

**Players:** 2–8. Use a separate counting-question bank for football only, with easy-to-medium prompts.

**Cycle:** choose the first holder randomly. The player after the current holder in entry order is the judge. Start one hidden random timer from 30 to 120 seconds. Keep the same question and timer for the entire cycle. The holder gives a spoken answer; a correct, non-repeated answer passes the bomb to the judge. A wrong or repeated answer leaves the bomb with its holder. The judge uses the question's accepted-answer list or maximum count to judge answers.

When the timer expires, give the current holder one mark. If they now have two marks, they receive the dare and the match ends. Otherwise that holder starts a new cycle with a new question and a new random timer. Marks persist between cycles. Once all verified questions have been used, reshuffle and reuse the bank. The first release contains 30 questions; the full target is 150.

### 4. Party Secret

**Players:** 5–15. Choose rounds at setup, from 5 through the player count; default to 5. There is no timer and no dare.

For each round, choose a random knower who has not been knower earlier in this match. Show the Pass the phone screen before revealing the secret. A secret stores a rule and examples that pass and fail.

Start the turn order with the player immediately after the knower in entry order, then continue through the other players. On a turn, the player says هخش بـ...; the knower marks the item allowed or disallowed. The player may privately enter one rule guess or skip. The knower confirms whether it is correct. A wrong guess blocks guessing on that player's next turn, but they still give an item. The knower never guesses. The first correct guess adds one point and ends the round. After ten full rotations (each non-knower has had ten turns) without a correct guess, reveal the rule and award no points. At match end, the highest individual score wins; all players tied at the highest score are co-winners.

The first release contains 50 secrets.

### 5. Acting

**Players:** 3–8. Use a title bank separate from movies/questions; provide 150 titles, split evenly into 50 films, 50 series, and 50 plays.

Every player acts exactly three times. Randomly select an actor only from players who have acted fewer than three times. Check for players × 4 available titles before starting: three performance titles plus capacity for one swap per player. Titles do not repeat within the match; a swapped-out title still counts as used.

Show Pass the phone before revealing a title to the actor. Each player may swap once per match before the timer starts. The acting time is 60 seconds. The actor manually selects the first correct guesser they heard or selects Nobody got it. The actor and selected guesser each receive one point; all other outcomes leave scores unchanged. After all players have acted three times, the lowest scorer receives a dare; tied lowest players draw one recipient with equal chances.

## Content requirements

### Quiz banks

There are eight subjects and three difficulties, with a target of 72 questions per subject/difficulty: 1,728 questions total. movies/questions contains 216 questions: at each difficulty, 36 film, 18 series, and 18 play questions.

Each trivia item includes id, subject, difficulty, question, correctAnswer, exactly eight distinct wrongAnswers, answerKind, semanticGroup, source, and verified. Wrong answers must match the correct answer's type, unit, era, and relevant detail; they must be definitely wrong and cannot be synonyms. Do not rewrite a question just to meet a count. Include only questions whose sources were reviewed and whose verified field is true.

### Counting prompts

Counting prompts for Under Pressure and The Bomb use a separate format from multiple-choice trivia. Include a stable ID, category, prompt, maxCount or an accepted-answer list for the judge, a source, and a verified status. Review the source before setting verified to true. Do not attach eight multiple-choice distractors.

### Other content

A Party Secret item has a rule plus passing and failing examples. An Acting item has a stable ID, title, and title category. Dare items are a separate bank; no new target count is specified in this spec.

### Release quantities

| Bank | First release | Full target |
|---|---:|---:|
| Quiz | 72 per subject/difficulty (1,728 total) | 72 per subject/difficulty (1,728 total) |
| Under Pressure | 20 per category (120 total) | 150 per category (900 total) |
| The Bomb | 30 football counting questions | 150 football counting questions |
| Party Secret | 50 secrets | 50 secrets |
| Acting | 150 titles | 150 titles |

Review supplied content in batches of 25. Automated checks cover counts, stable IDs, duplicate questions, exactly eight wrong answers, wrong-answer uniqueness, and correct-answer exclusion. Human review covers factual sources and semantic plausibility.

## Architecture and test strategy

- src/core/ owns shared phases, state creation, action validation, and the (state, action) -> state transition contract.
- src/modes/ owns one pure state transition module per mode.
- src/data/ owns separate data files per game bank/category.
- src/persistence/ owns the versioned localStorage adapter and validation.
- src/ui/ owns DOM rendering, templates, handoff screens, and browser timers. src/main.js wires input, transition calls, and rendering.
- Inject randomness and time into logic so tests can be deterministic. The logic must not access DOM, HTML, or storage.
- Automated tests use node:test; no libraries are required. Browser verification covers RTL, each mode flow, refresh/resume, offline operation, sound/vibration fallback, and invalid or repeated actions.

## Delivery phases

The execution tasks live in separate checklists:

1. tasks/logic.md — owner Developer A.
2. tasks/storage-and-data.md — owner Developer B.
3. tasks/dom-and-templates.md — owner Developer B.

The phase files specify task-level dependencies, verification, and interfaces. Developer A establishes the core action/state contract first; Developer B may start independent content-schema work in parallel, then integrates storage and UI against that contract.
