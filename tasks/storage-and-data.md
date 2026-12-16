# Storage & Data Phase — Implementation Tasks

> **For agentic workers:** Implement task by task. Keep each task independently reviewable and use tests first.

**Goal:** Provide validated content banks, deterministic selection, and robust versioned local persistence.

**Architecture:** src/data contains separate banks by mode/category. src/persistence owns the only localStorage adapter. Selection functions are pure when supplied with injected randomness and history.

**Tech Stack:** Browser ES modules; built-in Node node:test; no dependencies.

**Spec:** ../SPEC.md

## Global constraints

- Never rewrite a question solely to satisfy a count; report shortages for new source material.
- Every factual prompt needs a reviewed source before verified is true.
- Keep counting prompts separate from multiple-choice trivia.
- Ignore legacy sessionStorage saves; do not migrate them.
- SPEC.md is authoritative; this file contains execution tasks only.

## Review focus

- Arabic punctuation/diacritics do not hide duplicate IDs or questions.
- Corrupt storage never crashes startup.
- Unavailable storage leaves in-memory play available and clearly reports no save/resume.
- Preflight counts total unique valid items required for the selected match.
- Selection prioritizes never-used, then least-recently-used, while preventing within-match repeats.

---

### D1: Data schemas, validators, and Node test setup

**Owner:** Developer B  
**Depends on:** None; share schema with Developer A before L2–L12  
**Files:** Create package.json (ES module type; node --test; no dependencies), src/data/validate.js, test/data/validate.test.js.

**Interfaces produced:** validateQuizQuestion(item), validateCountingPrompt(item), validatePartySecret(item), validateActingTitle(item), and validateDare(item).

- [ ] Add failing tests for stable IDs, required fields, source review, verified status, and normalized duplicate content.
- [ ] Test Quiz: exactly eight distinct wrong answers, correct excluded, answerKind and semanticGroup required.
- [ ] Test counting prompts: maxCount or accepted-answer list, with reviewed source and verified status; no Quiz distractors.
- [ ] Keep D1 focused on schema validation; availability checks are covered in D8.
- [ ] Run node --test test/data/validate.test.js; confirm failures before implementation.
- [ ] Implement the schemas and publish exact field names to Developer A.
- [ ] Run the same command and confirm it passes.

### D2: Quiz banks and review batches

**Owner:** Developer B  
**Depends on:** D1; user-provided content batches  
**Files:** Create src/data/quiz/<subject>/<difficulty>.js for eight subjects and three difficulties.

- [ ] Add a manifest test for unique IDs and 72 questions per subject/difficulty (1,728 total).
- [ ] Ingest Quiz content in batches of 25 without rewriting questions for count.
- [ ] Validate all eight wrong answers per item and require source review before verified is true.
- [ ] Keep movies/questions at 216 total: per difficulty 36 film, 18 series, 18 play questions.
- [ ] Run node --test test/data/quiz; create a batch report of counts, duplicates, source status, and semantic-review failures.

### D3: Under Pressure banks

**Owner:** Developer B  
**Depends on:** D1; user-provided content batches  
**Files:** Create src/data/under-pressure/<category>.js for football, films, places, countries, food, and animals.

- [ ] Add tests for 20 first-release prompts per category (120 total), each with maxCount or accepted answers and a reviewed source.
- [ ] Ingest prompts in batches of 25; keep the full target of 150 per category (900 total) as a backlog count.
- [ ] Run node --test test/data/under-pressure; report any short category and do not pad by rewriting prompts.

### D4: The Bomb football bank

**Owner:** Developer B  
**Depends on:** D1; user-provided content batches  
**Files:** Create src/data/bomb/football.js.

- [ ] Add tests for 30 verified football counting prompts in the first release and the 150-question full target.
- [ ] Require a reviewed source plus maxCount or accepted-answer list for every prompt.
- [ ] Run node --test test/data/bomb; verify no duplicate IDs or prompts.

### D5: Party Secret and Acting banks

**Owner:** Developer B  
**Depends on:** D1; user-provided content batches  
**Files:** Create src/data/party/secrets.js and src/data/acting/titles.js.

- [ ] Add tests for 50 secrets, each with a rule and passing/failing examples.
- [ ] Add tests for 150 unique Acting titles split 50 films, 50 series, 50 plays.
- [ ] Ingest in batches of 25 and audit duplicates and missing fields.
- [ ] Run node --test test/data/party test/data/acting; report missing or duplicate entries.

### D6: Dare bank review

**Owner:** Developer B  
**Depends on:** D1; review of existing or user-supplied dares  
**Files:** Create src/data/dares.js.

- [ ] Add tests for stable unique IDs and non-empty dare text.
- [ ] Review each dare for suitability and keep the bank separate from mode rules; no target quantity is imposed by SPEC.md.
- [ ] Run node --test test/data/dares; report the usable count without inventing a required target.

### D7: Versioned localStorage adapter

**Owner:** Developer B  
**Depends on:** D1, L1  
**Files:** Create src/persistence/match-store.js; create test/persistence/match-store.test.js.

**Interfaces produced:** loadMatch(), saveMatch(state), clearMatch(), validateSnapshot(value). Save an envelope with schemaVersion, match state, active option order, remaining-time data, and content usage history.

- [ ] Add failing tests for save/load round trip, option order, timer restoration data, schema-version rejection, invalid state, and ignored sessionStorage.
- [ ] Test malformed JSON, denied localStorage access, quota/security exceptions, corrupt-save notice status, and memory-only status.
- [ ] Run node --test test/persistence/match-store.test.js; confirm failures before implementation.
- [ ] Implement guarded storage and explicit status results for the UI.
- [ ] Run the same command and confirm it passes.

### D8: Availability, usage history, and selection

**Owner:** Developer B  
**Depends on:** D1, D2–D6, D7  
**Files:** Create src/data/select.js; create test/data/select.test.js.

**Interfaces produced:** getAvailability(...); selectContent({ pool, usedThisMatch, lastUsed, random }).

- [ ] Add failing tests for total-supply preflight, within-match uniqueness, never-used priority, least-recently-used order, and equal-priority randomized choice.
- [ ] Add a Bomb test allowing reuse only after the verified Bomb bank is exhausted.
- [ ] Run node --test test/data/select.test.js; implement pure selectors and persist history through D7.
- [ ] Run the same command and confirm it passes.

### D9: Saved-match replacement contract

**Owner:** Developer B  
**Depends on:** D7, L1  
**Files:** Modify src/persistence/match-store.js; create test/persistence/replacement.test.js.

- [ ] Test that a valid saved match is not overwritten before explicit confirmation.
- [ ] Test that confirmed replacement clears only the active match and retains content history.
- [ ] Test corrupt-save notification/discard and permission to start fresh.
- [ ] Run node --test test/persistence; confirm all persistence tests pass. UI confirmation is U2.
