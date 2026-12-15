# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Friends and family hanging out together in person (*قعدة* / casual social gatherings and family sit-downs). Two players face off head-to-head by passing a single shared phone between turns while the rest of the room watches, reacts to the score reveal, and holds the loser to their dare.

## Product Purpose

Turn any in-person hangout into a fast, lively round of friendly competition with zero setup friction—no accounts, app installs, or extra devices. Success means two people can enter their names, pick a topic and difficulty, finish a brisk 12-question duel (6 questions each) on one phone, and land on a funny, room-safe dare that makes everyone want to pass the phone for another round.

## Positioning

An Arabic-first, single-device pass-and-play trivia duel built specifically for in-person Arab gatherings: instant browser start, blind 6-question turns backed by shape-matched wrong-answer distractors (so options cannot be guessed by length or format), and wholesome social dares (*عقوبات*) that work comfortably across both friend groups and family gatherings.

## Operating Context

Played primarily on a mobile phone passed hand-to-hand in living rooms, cafés, outings, and family gatherings. Because both players share one screen in close proximity, explicit turn hand-off pauses ("look away / pass the phone") protect each player's turn before questions render. Runs entirely in RTL Arabic (`lang="ar"`, `dir="rtl"`) in mobile and desktop browsers, where fast load times, offline resilience once opened, and effortless thumb tapping matter.

## Capabilities and Constraints

- **Core game flow:** Enter two distinct player names → select 1 of 5 categories (`ثقافة عامة`, `جغرافيا`, `تاريخ`, `أماكن`, `كرة قدم`) → select 1 of 3 difficulties (`سهل`, `متوسط`, `صعب`) → Player 1 hand-off screen → 6 blind multiple-choice questions (4 options labeled `أ`, `ب`, `ج`, `د`; selecting an option immediately advances without revealing right or wrong mid-turn) → Player 2 hand-off screen → 6 non-overlapping questions for Player 2 → final verdict showing both scores, declaring either a tie or the loser plus a random dare → replay prompt or farewell screen.
- **Fairness & distractor matching:** Questions drawn for Player 1 are excluded from Player 2's pool in the same match, and each question's 3 wrong answers are selected to match the structural shape of the correct answer (digit length for numbers, approximate word count for text, era markers like `هـ` / `ق.م`, units, or Latin symbols).
- **Technical architecture (binding constraint):** Mobile-first RTL web app built with zero-build vanilla HTML, CSS, and ES modules (`index.html`, `css/main.css`, `src/`). All questions, distractors, and dares live locally in static JavaScript (`src/storage/storage.js`) with no framework, build pipeline, backend server, or authentication.
- **Terminology:** Product name `فوازير` (*Fawazeer*); match/duel `تحدي`; loser's dare `العقوبة`.

## Brand Commitments

- **Identity:** `فوازير` (*Fawazeer*), paired in the current shell with the secondary English footer tagline *"MADE FOR A LITTLE FRIENDLY CHAOS. Play smart. Lose gracefully."*
- **Two-register Arabic voice:** Interface copy, prompts, validation alerts, and dares use warm, cheeky, encouraging Egyptian colloquial Arabic (*عامية مصرية*—e.g., *"يللا تحدي !"*, *"اسمك يا بطل"*, *"ابعت الموبايل للاعب التاني، والأول يبص بعيد"*), while trivia questions and answers stay in clear, accurate Modern Standard Arabic (*فصحى*).
- **Wholesome social tone:** Dares (*عقوبات*) must remain playful, witty, performative, and respectful—never mean-spirited, invasive, or awkward in mixed friend or family company.

## Evidence on Hand

- **Bundled dataset (`src/storage/storage.js`):**
  - **4,100 trivia questions** and **12,300 wrong-answer distractors** across 5 categories and 3 difficulty levels: `generalKnowledge` (1,000 questions / 3,000 distractors), `geography` (1,000 / 3,000), `history` (1,000 / 3,000), `places` (1,000 / 3,000), and `football` (100 / 300).
  - **100 social dares (`punishments`)** in Egyptian Arabic covering funny commentary, tongue twisters, charades, compliments, and light room challenges.
- **Working web implementation:** Single-page DOM shell and state machine in `index.html`, `src/main.js`, `src/game/game.js`, `src/game/templates.js`, and `css/main.css`.
- **Absences (do not fabricate):** `assets/` is currently empty—there are no custom logo graphics, illustrations, audio/sound effects, photography, user testimonials, analytics/benchmarks, or pricing tiers.

## Product Principles

- **Zero friction to the first turn:** Getting from opening the page to Player 1's first question must take seconds—never gate play behind sign-ups, tutorials, or setup clutter.
- **Honor the single-phone hand-off:** Design every flow around two people sharing one device in a noisy room, with unmistakable turn ownership and clear hand-off moments before questions appear.
- **Keep trivia genuinely competitive:** Preserve shape-matched distractors and non-overlapping draws so rounds reward real knowledge rather than format-guessing or repeat questions.
- **Friendly chaos, never mean chaos:** Treat the loser's dare as a shared group laugh that leaves everyone eager for a rematch, keeping every penalty kind and gathering-safe.
- **Stay self-contained and instant:** Preserve the zero-build, locally bundled vanilla web architecture so the game runs reliably anywhere without backend dependencies.

## Accessibility & Inclusion

Native RTL Arabic document structure (`lang="ar"`, `dir="rtl"`), mobile safe-area and single-viewport ergonomics for comfortable one-handed phone passing, keyboard focus outlines, and `prefers-reduced-motion` support. No separate external accessibility certification target has been formally specified yet.
.
