# DOM & Templates Phase — Implementation Tasks

> **For agentic workers:** Implement task by task. Use tests first where the view can be tested without a browser; finish with manual browser verification.

**Goal:** Present each mode clearly in Arabic RTL and connect user actions to pure state transitions.

**Architecture:** src/ui maps state to templates; src/main.js handles events, browser clocks/storage status, and render calls. It does not implement game rules.

**Tech Stack:** HTML, CSS, vanilla browser ES modules, PWA service worker/manifest, built-in Node tests where applicable.

**Spec:** ../SPEC.md

## Global constraints

- Use youthful Egyptian Arabic copy and RTL layout.
- Do not place game rules or storage logic in templates.
- Show a Pass the phone handoff before every secret/title reveal, including after refresh.
- Disable or reject invalid actions and repeated clicks.
- Runtime must work offline after install/cache and must not require a remote API or external library.

## Review focus

- One player's secret/title is not exposed on a shared screen before the handoff step.
- Timer views render remaining time from persisted state instead of restarting on refresh.
- A handoff or feedback screen does not accidentally advance a game turn twice.
- Small-screen RTL layout keeps answers, timer, and counter usable.
- Missing audio/vibration support or muted mode never blocks gameplay.

---

### U1: State-driven renderer and common shell

**Owner:** Developer B  
**Depends on:** L1, D1, D7  
**Files:** Create src/ui/render.js, src/ui/common-templates.js; modify index.html, src/main.js, css/main.css.

**Interfaces consumed:** transition(state, action, deps), loadMatch, saveMatch, and the phase/action table from L1 and D7.

- [ ] Add rendering tests that each known mode/phase maps to the expected template and unknown phase displays a safe fallback.
- [ ] Add tests that template interpolation escapes player names and question text.
- [ ] Run node --test test/ui/render.test.js; confirm failures before implementation.
- [ ] Implement render(state) and shared shell without mode rules; wire a single delegated event path to transition.
- [ ] Run node --test test/ui/render.test.js and confirm it passes.

### U2: Mode selection, setup, validation, and saved-match flow

**Owner:** Developer B  
**Depends on:** U1, D1, D7, D8, L1  
**Files:** Create src/ui/setup-templates.js; modify src/main.js.

- [ ] Add tests/manual checklist for mode-specific player limits, trimmed unique names, and entry-order retention.
- [ ] Add tests/manual checklist for each mode's content preflight formula and clear shortage message.
- [ ] Verify one valid saved match prompts before replacement; resume restores mode/state; cancel retains the saved match.
- [ ] Verify invalid/corrupt save is reported, ignored, and permits a new match; unavailable storage permits in-memory play with a visible notice.
- [ ] Run node --test test/ui/setup.test.js; verify setup flows in a browser at 320px and desktop widths.

### U3: Quiz screens

**Owner:** Developer B  
**Depends on:** U1, U2, L2–L4, D2, D8  
**Files:** Create src/ui/quiz-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for setup, rules intro, question, selected-answer feedback, Next, tie-break intro/questions, score, dare, reroll, and rematch.
- [ ] Verify exactly four choices, same option order after pass/resume, one lifeline max per turn, and disabled actions in tie-break/passed question.
- [ ] Verify validation messages and accessible focus/announcements in Arabic RTL.
- [ ] Run node --test test/ui/quiz.test.js; manually play a full match including a passed question and tie-break.

### U4: Under Pressure screens

**Owner:** Developer B  
**Depends on:** U1, U2, L5–L6, D3, D8  
**Files:** Create src/ui/pressure-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for category setup, opener state, bid raise/withdraw, winner reveal, counter, judge +1/-1, and timer.
- [ ] Verify counter correction changes only the count; player scores change only on challenge success/timeout.
- [ ] Verify the same selected category is used for the whole match and each player's two openings are tracked.
- [ ] Run node --test test/ui/pressure.test.js; manually complete a successful and timed-out challenge.

### U5: The Bomb screens and timer display

**Owner:** Developer B  
**Depends on:** U1, U2, L7–L8, D4, D8  
**Files:** Create src/ui/bomb-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for random-holder display, hidden timer, spoken-answer judge controls, pass-to-judge, wrong/repeated answer, mark count, new cycle, and two-mark end.
- [ ] Verify timer/holder/question/marks restore accurately after refresh and a new cycle starts a new timer without clearing marks.
- [ ] Verify expiry awards one mark and repeated expiry events cannot award a second mark after the match ends.
- [ ] Run node --test test/ui/bomb.test.js; manually verify a full cycle and offline refresh.

### U6: Party Secret handoff and private guesses

**Owner:** Developer B  
**Depends on:** U1, U2, L9–L10, D5, D8  
**Files:** Create src/ui/party-secret-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for round-count range/default, knower handoff, secret display, first turn after knower, allowed/disallowed item controls, and private guess entry.
- [ ] Verify the guess is hidden from other players, shown only for knower confirmation, and the ten-rotation reveal has no score change.
- [ ] Verify a wrong guess blocks only that player's next guessing opportunity, not their next item turn.
- [ ] Run node --test test/ui/party-secret.test.js; manually test a solved and unsolved round.

### U7: Acting screens and timer

**Owner:** Developer B  
**Depends on:** U1, U2, L11–L12, D5, D8  
**Files:** Create src/ui/acting-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for actor handoff, title secrecy, swap before timer, 60-second countdown, actor selection of first correct guesser or nobody, and three acts per player.
- [ ] Verify actor cannot select themselves as guesser and score changes only for actor plus selected guesser.
- [ ] Verify title order and remaining time survive refresh but title remains hidden until handoff.
- [ ] Run node --test test/ui/acting.test.js; manually complete a round with swap and timeout.

### U8: Shared score and dare result screens

**Owner:** Developer B  
**Depends on:** U3–U7, L4, L6, L8, L10, L12  
**Files:** Create src/ui/result-templates.js; modify src/main.js, css/main.css.

- [ ] Add tests/manual checks for each mode's winner/loser rule, tie draw, co-winners in Party Secret, and unique dare selection.
- [ ] Verify rerollDare changes only the dare and leaves the selected player unchanged.
- [ ] Run node --test test/ui/results.test.js; manually inspect all result states in RTL.

### U9: PWA, offline assets, sound, vibration, and mute

**Owner:** Developer B  
**Depends on:** U1–U8, D2–D7  
**Files:** Create manifest.webmanifest, service-worker.js, local PWA icons/audio as supplied; modify index.html, src/main.js, css/main.css.

- [ ] Add checks for manifest metadata, service-worker asset list, and local-only runtime dependencies.
- [ ] Verify installation and first-load caching through a static local server; then disable network and reload all five modes.
- [ ] Verify sounds and vibration are optional, the mute control works, and unsupported APIs do not throw or block actions.
- [ ] Verify offline save/resume and timer restoration after refresh.
