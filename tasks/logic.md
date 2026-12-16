# Logic Phase — Implementation Tasks

> **For agentic workers:** Implement task by task. Keep each task independently reviewable and use tests first.

**Goal:** Implement deterministic state transitions and exact rules for all five modes.

**Architecture:** src/core owns the shared state/action contract. Each src/modes module handles only its own rules and returns state. Randomness and time are injected.

**Tech Stack:** Browser ES modules; built-in Node node:test; no dependencies.

**Spec:** ../SPEC.md

## Global constraints

- No DOM, HTML strings, browser storage, or direct global randomness/time in logic modules.
- Reject invalid-phase actions and repeated submissions.
- Use exact limits, counts, scoring, and transitions in SPEC.md.
- Follow the interfaces established in L1.

## Review focus

- A passed answer cannot reorder or repeat a player's ordinary turn.
- Quiz tie-break scores remain separate from match scores.
- Acting always selects from players who still need turns.
- Bomb expiry preserves marks and starts the next cycle with the exploding holder.
- Duplicate actions cannot award duplicate points or advance state twice.

---

### L1: Shared state, actions, and phase guards

**Owner:** Developer A  
**Depends on:** D1  
**Files:** Create src/core/state.js, src/core/reducer.js, src/core/actions.js; create test/core/state.test.js and test/core/actions.test.js.

**Interfaces produced:** createInitialState({ mode, players, settings }); transition(state, action, { random, now }) -> nextState; explicit phase/action table.

- [ ] Add failing tests for valid/invalid action-phase pairs, player count/name validation, and duplicate action IDs.
- [ ] Run node --test test/core/state.test.js test/core/actions.test.js; confirm failure before implementation.
- [ ] Implement shared state creation and phase guards without DOM or storage access.
- [ ] Run the same command and confirm it passes.

### L2: Quiz setup, question turns, and base scoring

**Owner:** Developer A  
**Depends on:** L1, D1 and D8 in storage-and-data.md  
**Files:** Create src/modes/quiz.js; create test/modes/quiz-turns.test.js.

- [ ] Add failing tests for 2–8 players, six rounds, entry-order turns, correct +1/wrong 0, and Quiz supply rejection.
- [ ] Add tests for four options with exactly one correct answer, answer feedback, Next action, and no duplicate turn advance.
- [ ] Run node --test test/modes/quiz-turns.test.js; confirm failure before implementation.
- [ ] Implement Quiz setup and base turn transitions using the D8 selector interface.
- [ ] Run the same command and confirm it passes.

### L3: Quiz lifelines and pass scheduling

**Owner:** Developer A  
**Depends on:** L2, D1, D8  
**Files:** Modify src/modes/quiz.js; create test/modes/quiz-lifelines.test.js.

- [ ] Add tests for one use of each lifeline per match and at most one lifeline per ordinary turn.
- [ ] Add tests for 50/50 removing two wrong choices and swap preserving subject/difficulty while marking the old question used.
- [ ] Add tests for pass preserving question and option order, disabling receiver lifelines/re-pass, awarding only the receiver on correct, consuming only the passer's slot, and leaving the schedule unchanged if the receiver already played.
- [ ] Run node --test test/modes/quiz-lifelines.test.js; confirm failure before implementation.
- [ ] Implement and run the same command to confirm it passes.

### L4: Quiz tie-break, dare, reroll, and rematch

**Owner:** Developer A  
**Depends on:** L2, L3, D1, D8  
**Files:** Modify src/modes/quiz.js; create test/modes/quiz-ending.test.js.

- [ ] Add tests for all tied-low players (including everyone) answering first question in entry order, then second question in entry order, with separate scores and no lifelines.
- [ ] Add tests for unique tie-break low receiving the dare and equal-probability draw among players still tied for low.
- [ ] Add tests for rerollDare changing only the dare and rematch resetting score/lifelines while retaining content history and rechecking supply.
- [ ] Run node --test test/modes/quiz-ending.test.js; implement and confirm it passes.

### L5: Under Pressure setup and bidding

**Owner:** Developer A  
**Depends on:** L1, D1, D8  
**Files:** Create src/modes/under-pressure.js; create test/modes/pressure-bidding.test.js.

- [ ] Add tests for 2–8 players, one category per match, players × 2 challenges, and each player opening twice in entry order.
- [ ] Add tests for opener bid >=1, maximum bid, raise/withdraw flow, and final active bidder.
- [ ] Run node --test test/modes/pressure-bidding.test.js; confirm failure before implementation.
- [ ] Implement auction state transitions and run the same command to confirm it passes.

### L6: Under Pressure performance, score, and match end

**Owner:** Developer A  
**Depends on:** L5, D1, D8  
**Files:** Modify src/modes/under-pressure.js; create test/modes/pressure-performance.test.js.

- [ ] Add tests for the next player after performer as judge, counter-only +1/-1, ignored wrong/repeated items, and time 10 + 5 × bid.
- [ ] Add tests for success awarding performer +1, timeout awarding all other players +1, lowest-score dare, and equal-chance draw on a tie.
- [ ] Run node --test test/modes/pressure-performance.test.js; implement and confirm it passes.

### L7: Bomb cycle, holder, and marks

**Owner:** Developer A  
**Depends on:** L1, D1, D8  
**Files:** Create src/modes/bomb.js; create test/modes/bomb-cycle.test.js.

- [ ] Add tests for random first holder, fixed question during a cycle, judge following holder in entry order, and correct answer passing the bomb to the judge.
- [ ] Add tests for wrong/repeated answers keeping the bomb, mark persistence, and exploding holder starting the next cycle.
- [ ] Add tests for two-mark match end and dare assignment.
- [ ] Run node --test test/modes/bomb-cycle.test.js; implement and confirm it passes.

### L8: Bomb timer, exhaustion, and refresh state

**Owner:** Developer A  
**Depends on:** L7, D1, D8  
**Files:** Modify src/modes/bomb.js; create test/modes/bomb-timer.test.js.

- [ ] Add deterministic tests for a hidden 30–120 second timer through injected random and now functions.
- [ ] Add tests for one mark per expiry event and a new timer/question on the next cycle.
- [ ] Add tests for reshuffling/reuse only after the verified Bomb bank is exhausted.
- [ ] Run node --test test/modes/bomb-timer.test.js; implement and confirm it passes.

### L9: Party Secret setup and turn order

**Owner:** Developer A  
**Depends on:** L1, D1, D8  
**Files:** Create src/modes/party-secret.js; create test/modes/party-setup.test.js.

- [ ] Add tests for 5–15 players, round range 5..playerCount, default 5, and unique knower selection.
- [ ] Add tests that the first non-knower turn starts after the knower and continues in entry order.
- [ ] Add tests for secret content selection without repeats in a match.
- [ ] Run node --test test/modes/party-setup.test.js; implement and confirm it passes.

### L10: Party Secret guessing and results

**Owner:** Developer A  
**Depends on:** L9, D1, D8  
**Files:** Modify src/modes/party-secret.js; create test/modes/party-guessing.test.js.

- [ ] Add tests for allowed/disallowed item results, private guess action, skip, and knower never guessing.
- [ ] Add tests for wrong guess blocking only the player's next guessing turn while allowing their item turn.
- [ ] Add tests for first correct guess +1 ending the round, ten full rotations revealing without points, highest score winning, and co-winners on a tie.
- [ ] Run node --test test/modes/party-guessing.test.js; implement and confirm it passes.

### L11: Acting rotation, eligibility, and title swap

**Owner:** Developer A  
**Depends on:** L1, D1, D8  
**Files:** Create src/modes/acting.js; create test/modes/acting-rotation.test.js.

- [ ] Add tests for 3–8 players, three acts per player, random actor selection restricted to eligible players, and players × 4 supply.
- [ ] Add tests for one pre-timer swap per player and old/new titles both counting as used.
- [ ] Run node --test test/modes/acting-rotation.test.js; implement and confirm it passes.

### L12: Acting timer, score, and results

**Owner:** Developer A  
**Depends on:** L11, D1, D8  
**Files:** Modify src/modes/acting.js; create test/modes/acting-result.test.js.

- [ ] Add tests for 60-second injected timer, actor selecting first correct guesser or Nobody got it, and only actor/guesser receiving +1.
- [ ] Add tests for no score change on timeout, lowest-score dare, and equal-chance draw on a tie.
- [ ] Run node --test test/modes/acting-result.test.js; implement and confirm it passes.

### L13: Cross-mode action and determinism review

**Owner:** Developer A  
**Depends on:** L2–L12, D1, D8  
**Files:** Modify src/core/reducer.js; create test/core/cross-mode.test.js.

- [ ] Add tests that all five modes reject invalid-phase actions and ignore duplicate action IDs.
- [ ] Add deterministic tests with injected random and fake now; verify duplicate timer-expiry events cannot be applied twice.
- [ ] Run node --test; confirm all logic tests pass.
- [ ] Map every logic requirement in SPEC.md to a named test before handoff.
