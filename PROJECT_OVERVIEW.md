# Project Overview

## 1. What the project does

The code implements an Arabic, right-to-left, browser-based multiplayer quiz game. A player sets up a match for 2–8 players, chooses one of five subjects and an easy, medium, or hard difficulty, then starts a six-round quiz in which players take turns answering multiple-choice questions. Each player receives three lifelines (remove two wrong answers, replace a question, or pass it to another player). Scores are tracked; the lowest-scoring player or players receive a randomly selected dare, with a two-question tie-breaker when needed. The interface also offers resuming a saved in-progress match and rematches.

This description is based on the UI templates and game state transitions in the source. The game is local to the browser; no multiplayer networking or server is present in the inspected code.

## 2. Tech stack and main dependencies

- HTML5 provides the page shell, dialog, accessibility announcer, and module entry point.
- CSS styles the responsive, dark, RTL interface. It uses CSS cascade layers, custom properties, and modern CSS features.
- Browser-native JavaScript ES modules implement the UI controller, game engine, templates, and data.
- The browser `sessionStorage` API saves and resumes match state for the current tab session.
- Google Fonts is referenced by `index.html` for the Cairo typeface. It needs network access to load; local fallback fonts are specified.
- No third-party JavaScript packages, package manifest, build tool, or backend/API are present in the tracked project files.

## 3. Folder structure and file roles

```text
.
├── index.html                 Page shell and JavaScript module entry point
├── css/
│   └── main.css               Design tokens, layout, components, and responsive styling
└── src/
    ├── main.js                DOM controller, rendering, input validation, and event handling
    ├── game/
    │   ├── game.js            Game state, rules, question selection, scoring, and session persistence
    │   └── templates.js       HTML string templates for screens and player rows
    └── storage/
        └── storage.js         Bundled question banks and dare text
```

The `.git/` directory is repository metadata, not an application source folder.

## 4. How data flows

1. The browser loads `index.html`, which includes `css/main.css` and starts `src/main.js` as a module.
2. `main.js` imports the game engine and template constants. It renders `game.homePage()` into the `#root` element and registers delegated form and button event handlers.
3. Form submission validates player names (including case-insensitive duplicates), player count, subject, and difficulty, then calls `game.start(...)`.
4. `game.js` owns the in-memory match state and rules. It selects data from `storage.js`, creates randomized answer choices, advances turns and tie-breakers, applies lifelines, and updates scores.
5. For each state transition, `game.js` calls a function from `templates.js` to produce the next screen as an HTML string. `main.js` inserts that string into `#root`, manages focus and screen-reader announcements, and wires the next interaction.
6. Match snapshots are JSON serialized under the `fawazeer_match_v3` key in browser `sessionStorage`; the engine validates snapshots before offering resume. No HTTP API or remote data store is used.

## 5. Naming and code conventions observed

- JavaScript variables and functions use `camelCase` (for example, `startMatch`, `activeQuestion`).
- Constants use `UPPER_SNAKE_CASE` (for example, `MAX_PLAYERS`, `QUESTIONS_PER_PLAYER`).
- CSS classes and custom properties use `kebab-case` (for example, `.player-row`, `--bg-panel`).
- UI actions and state are connected through semantic IDs/classes and `data-action` / `data-*` attributes.
- JavaScript modules use named exports and relative import paths; templates return HTML strings.
- The stylesheet groups rules into cascade layers and uses custom properties for theme and spacing values.
- User-facing game text is primarily Egyptian Arabic. The document declares Arabic language and RTL direction.

## 6. How to run it and how to test it

There is no build step or dependency installation indicated by the tracked files. Serve the project root with a local static HTTP server so the browser can load ES modules. For example, from the project directory, if Python is installed:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000/` in a browser. Directly opening `index.html` as a `file:` URL may prevent module loading in some browsers.

No automated test files, test runner, or test command are present in the tracked project. Testing is therefore unclear beyond manual browser checks. A manual check can cover setup validation, starting and completing a match, each lifeline, tie-breaker behavior, dare reroll, exit confirmation, and resume within the same tab session.

## 7. Unclear or suspicious

- `src/storage/storage.js` is named as if it implemented persistence, but it exports question banks and punishments. Actual match persistence is implemented in `src/game/game.js` using `sessionStorage`. This may be intentional naming, but the reason is unclear.
- Question content is stored as large JavaScript arrays. Whether the data has a separate source, maintenance process, or validation is unclear.
- The Google Fonts stylesheet is a remote dependency. Offline behavior uses fallback fonts; whether offline use is a requirement is unclear.
- No `README`, package manifest, automated tests, deployment configuration, or documented supported browsers are present in the tracked files, so project-specific setup and release conventions are unclear.
- The exact hosting environment and whether this project is deployed anywhere are unclear.
