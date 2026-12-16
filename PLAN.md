# Fawazeer Remake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Track completion with the checkboxes here and in the phase checklists.

**Goal:** Implement the approved Arabic RTL Fawazeer remake according to `SPEC.md`.

**Architecture:** Pure state transitions live in `src/core/` and `src/modes/`; validated content, selection, and persistence live in `src/data/` and `src/persistence/`; `src/ui/` and `src/main.js` render state and route browser events. Work is split into three detailed checklists, one for each phase.

**Tech Stack:** HTML, CSS, browser ES modules, `localStorage`, PWA service worker, and Node's built-in `node:test`; no third-party dependencies.

**Spec:** `SPEC.md` is authoritative for behavior and acceptance criteria. `tasks/logic.md`, `tasks/storage-and-data.md`, and `tasks/dom-and-templates.md` hold the task details. This plan coordinates execution and does not replace or redefine the spec.

## Global Constraints

- Static browser app only; no backend, online play, runtime libraries, or external test dependencies.
- Use Arabic RTL and youthful Egyptian Arabic copy; keep code identifiers in English.
- Logic returns state only and has no DOM, HTML, storage, or direct global random/time access.
- Inject randomness and time for deterministic tests; automated tests use `node --test`.
- Reject invalid-phase actions and duplicate submissions.
- Use versioned, validated `localStorage`; ignore legacy `sessionStorage` saves.
- Prevent within-match content repeats except The Bomb after its verified bank is exhausted.
- Keep `SPEC.md` as the single source of product truth; phase files are execution checklists.

## Review Focus

- Passed Quiz questions retain their original option order and do not change the entry-order schedule.
- Refresh restores phase, content, option order, and remaining time without revealing a private secret before handoff.
- Corrupt or unavailable storage never blocks a fresh in-memory match.
- Preflight checks total unique valid content for the selected setup, with no silent difficulty fallback.
- Duplicate actions and timer expiry events cannot award points or advance a phase twice.

---

## Phase 1 — Logic (Developer A)

Detailed checklist: `tasks/logic.md`.

- [ ] **L1:** Build shared state, action contracts, phase guards, and validation. Depends on D1.
- [ ] **L2–L4:** Implement Quiz setup, turns, scoring, lifelines, passing schedule, tie-breaks, dares, reroll, and rematch. Follow dependencies in `tasks/logic.md`; L2 and L4 use D8 selection interfaces.
- [ ] **L5–L6:** Implement Under Pressure bidding, challenge counter, judge actions, timers, scoring, and match end. Depends on L1 and D8.
- [ ] **L7–L8:** Implement Bomb cycles, holder/judge flow, timer, persistent marks, and bank exhaustion behavior. Depends on L1 and D8.
- [ ] **L9–L10:** Implement Party Secret rounds, knower/turn order, private guesses, lockout, reveal, and co-winners. Depends on L1 and D8.
- [ ] **L11–L12:** Implement Acting eligibility, swaps, timers, scoring, and results. Depends on L1 and D8.
- [ ] **L13:** Run cross-mode action/determinism checks and map every logic requirement to a named test. Depends on L2–L12 and D8.

**Phase gate:** `node --test` passes for logic suites; all invalid/repeated actions are rejected; each mode's specified edge cases have deterministic tests.

## Phase 2 — Storage & Data (Developer B)

Detailed checklist: `tasks/storage-and-data.md`.

- [ ] **D1:** Define schemas, validators, and Node test setup; publish interfaces before mode logic consumes them.
- [ ] **D2–D6:** Add and review Quiz, Under Pressure, Bomb, Party Secret, Acting, and dare banks in content batches. These depend on verified, user-provided content and must report shortages rather than fabricate entries.
- [ ] **D7:** Implement versioned localStorage save/load/clear and snapshot validation. Coordinate with L1 state shape.
- [ ] **D8:** Implement availability checks, usage history, priority selection, and Bomb exhaustion/reuse behavior. Depends on D1–D7 as described in the checklist.
- [ ] **D9:** Implement the saved-match replacement contract, preserving content history. Depends on D7 and L1.

**Phase gate:** `node --test test/data test/persistence` passes; schema and source checks pass; each bank has a reviewed count report; malformed/unavailable storage returns explicit safe status.

## Phase 3 — DOM & Templates (Developer B)

Detailed checklist: `tasks/dom-and-templates.md`.

- [ ] **U1:** Build state-driven renderer, shared templates, and delegated event routing. Depends on L1, D1, and D7.
- [ ] **U2:** Build mode setup, player validation, supply preflight, resume, replacement confirmation, and storage notices. Depends on U1, L1, D7, and D8.
- [ ] **U3–U8:** Add Quiz, Under Pressure, Bomb, Party Secret, Acting, and shared results screens in dependency order. Follow the exact dependencies in the UI checklist.
- [ ] **U9:** Add PWA/offline assets, optional sound/vibration, and mute behavior after all gameplay screens are integrated.

**Phase gate:** UI checks pass; browser verification covers all five full flows, invalid/repeated actions, RTL at narrow and desktop widths, refresh/resume, private handoff, offline play, and optional API fallbacks.

## Cross-Phase Execution Order

1. [ ] Start D1 to lock data schemas and Node test setup.
2. [ ] Start L1 after D1 publishes the shared contract. D2–D6 may proceed independently when reviewed content batches are available.
3. [ ] Complete D7 against the agreed L1 state shape.
4. [ ] Complete D8 after bank schemas and selection requirements are established; then finish dependent mode logic tasks.
5. [ ] Complete D9 and integrate U1–U2 against the stable state and persistence interfaces.
6. [ ] Complete mode UI tasks U3–U8 alongside their ready logic/data modules, respecting task-level dependencies.
7. [ ] Complete U9, run the full automated suite, and perform the browser/offline acceptance pass.
8. [ ] Review every SPEC.md requirement against its named tests and manual checks; report any content shortage or unresolved question explicitly.

## Completion Checklist

- [ ] All L1–L13 tasks are checked in `tasks/logic.md`.
- [ ] All applicable D1–D9 tasks are checked in `tasks/storage-and-data.md`; content shortages are documented rather than padded.
- [ ] All U1–U9 tasks are checked in `tasks/dom-and-templates.md`.
- [ ] Full `node --test` suite passes.
- [ ] Browser acceptance checks in `SPEC.md` pass, including offline refresh/resume and RTL handoff behavior.
- [ ] No product behavior has been introduced outside `SPEC.md`; update the spec first if an approved decision changes.
