# Repository Guidelines

## Project Structure & Module Organization

This repository is a framework-free catalog of two-player paper-and-pencil
games, built with Vite as a progressive web app.

- `index.html` loads the browser entry point at `src/main.js`.
- `src/router.js` maps hash URLs to views so static hosting supports refresh and deep links.
- `src/screens/` contains pure screen templates; `src/game/` contains rules and board rendering.
- `src/state/` owns persistence, while `src/services/` contains browser integrations such as audio.
- `style.css` defines the responsive presentation.
- `public/` contains the manifest, icons, service worker, and static audio.
- `scripts/build-sw.js` generates the production service-worker cache list.
- `test/` contains Node-based unit tests for the game model.
- `vite.config.js` contains Vite configuration.

Keep game logic independent from DOM code so it remains easy to test.

## Design Direction (Required)

Before creating a game, or changing any game's interface, copy, icons, animation, sound, or navigation, read `DESIGN_DIRECTION.md` in full. Internal fixes that do not change what players see, hear, or read do not require it.

- `DESIGN_DIRECTION.md` decides look, motion, sound, copy, and shared screens. `GDD.md` decides game rules. `*_PLAN.md` files cover specific tasks and never override either one.
- `DESIGN_DIRECTION.md` also overrides existing UI code. If a current game contradicts it, do not copy that pattern; mention it instead of fixing it unasked.
- New games must meet its section 2. If one does not, say so and stop before writing code.
- No animation may exceed 4.6 seconds or block input.
- If a game rule needs an exception, propose it and wait for approval. Do not edit `DESIGN_DIRECTION.md` on your own.
- Before finishing, go through its section 10 and report anything unmet or unverified.

## Build, Test, and Development Commands

Use Node.js 24+, 22.13+, or 20.19+:

```sh
npm install
npm run dev
npm run dev:qa
npm run build
npm run preview
npm test
npm run test:coverage
npm run lint
npm run format:check
```

`npm run dev` starts Vite with hot reload. `npm run dev:qa` starts the same server on the fixed port 5173 and fails if that port is unavailable. `npm run build` creates `dist/` and refreshes its offline cache manifest. `npm run preview` serves the production build locally. `npm test` runs the Node test suite; `npm run test:coverage` also reports coverage. `npm run lint` checks JavaScript, while `npm run format` applies Prettier and `npm run format:check` verifies formatting. Run lint, tests, formatting checks, and the production build before submitting changes.

## Coding Style & Naming Conventions

Use modern ES modules and browser APIs; avoid runtime dependencies unless they provide clear value. For new multiline blocks, use two-space indentation, semicolons, and single-quoted strings where practical. Use `camelCase` for functions and variables, and `PascalCase` for classes such as `Game`. Keep CSS class names lowercase and descriptive (`boardwrap`, `splash-title`).

ESLint enforces JavaScript correctness and environment-specific globals. Prettier formats JavaScript, CSS, HTML, JSON, and Markdown with a 100-column target and single-quoted JavaScript strings. Keep edits focused and escape user-provided content before inserting it into HTML.

## Testing Guidelines

Name tests `*.test.js`; keep rule coverage in `test/game.test.js` and route coverage in `test/router.test.js`. Add regression tests for game-state defects. Also manually verify both board sizes, refresh/deep-link behavior, resume/rematch behavior, settings persistence, keyboard activation, and mobile layout. For UI changes, test light and dark themes.

## Browser QA

Run `npm run qa:hex` for the deterministic Hex browser matrix. The command manages `npm run dev:qa`,
uses one headless Chromium session, prints only assertion counts, and stores screenshots, traces, and
logs under `output/playwright/`. Use a headed Playwright CLI session only for focused visual diagnosis.

For ad hoc visual inspection, use Playwright with `npm run dev:qa`. Reuse the same browser session and take a new snapshot only after navigation or significant DOM changes. Store screenshots, traces, and other artifacts under `output/playwright/`.

Firefox is the only browser installed locally. Use it for local browser checks and screenshots, and ask before installing Chrome, Chromium, or any other browser. If a test requires a browser that is unavailable, report that limitation.

Before each independent flow, reset persisted game state so results are deterministic. Verify both board sizes, resume/rematch behavior, light and dark themes, keyboard interaction, and a mobile viewport.
On the mobile viewport, also check the catalog at 200% text-only zoom. The title should wrap as needed, the Settings button should stay visible and operable, and the page should fit without horizontal scrolling.

## Commit & Pull Request Guidelines

No Git history is available in this checkout. Use short, imperative commit subjects, for example `Fix resumed game turn state`. Pull requests should explain the behavior changed, list verification performed, link relevant issues, and include screenshots or recordings for visible UI changes. Call out storage, service-worker, or compatibility changes explicitly.
