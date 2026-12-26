# Paper & Pencil Games — Game Design Document

**Document status:** Living product direction  
**Product version reviewed:** 0.4.0  
**Current-state review:** December 17, 2026

## 1. Product summary

Paper & Pencil Games is a local, two-player collection that recreates games people can draw and
play together on a sheet of paper. It is designed primarily for two people sharing one phone or
tablet in the same room. The app should feel like passing a notebook back and forth, while removing
the tedious parts of paper play: drawing a clean board, remembering scores, checking rules, and
preserving a game when the browser closes.

The collection currently contains five playable games:

- Dots & Boxes
- Tic-Tac-Toe
- Hex
- Sprouts
- Hangman

The long-term direction is to add more paper-and-pencil games without turning the product into a
generic board-game portal. Every addition should preserve the same intimate, tactile identity and
should reuse the collection's shared player, settings, persistence, result, and replay systems.

## 2. Product vision

> Open a familiar sheet of paper, hand the device to a friend, and begin playing in seconds.

The product should become a small, coherent library of games that:

- require little or no equipment beyond paper and a pencil in their original form;
- work well for two people together on one device;
- are easy to learn from a short illustrated explanation;
- remain useful without an account, network connection, or external service;
- feel handmade, friendly, and calm rather than competitive or casino-like.

### Design pillars

1. **Shared-device first.** Both players must be able to read status and act comfortably from
   opposite sides of a phone or tablet.
2. **Paper is the interface.** Pencil lines, ink colors, imperfect shapes, handwriting, and quiet
   classroom ambience form one consistent visual and audio language.
3. **Rules stay honest.** Game models are independent from the DOM, reject illegal moves, restore
   saved state safely, and determine results without relying on presentation code.
4. **Start quickly, remember locally.** A new round takes only a few decisions. Active games,
   profiles, preferences, and results survive refreshes in local storage.
5. **Accessible without losing character.** Keyboard operation, readable labels, non-color cues,
   reduced motion, responsive layouts, and English/Spanish localization are product requirements.
6. **A collection, not five separate apps.** Shared behavior should remain predictable while each
   game keeps the rules, board, terminology, and feedback that make it distinct.

## 3. Audience and play context

### Primary audience

- Friends, classmates, partners, siblings, and parents playing face-to-face.
- Players looking for a short activity on one available phone or tablet.
- People who know a game from paper and want a convenient board and scorekeeper.

### Secondary audience

- New players learning from the illustrated rules.
- Returning pairs who value remembered names, ink colors, and match history.
- Players installing the PWA for offline use.

### Typical sessions

- A quick 2–5 minute round of Tic-Tac-Toe.
- A short or medium Dots & Boxes, Hex, or Sprouts match.
- A pass-the-device Hangman round with a privately entered word.
- Several rematches between the same two local player profiles.
- Reviewing the final board or replaying the latest match move by move.

## 4. Current player experience

### Collection flow

1. The welcome screen leads to the localized game catalog.
2. A player selects one of five available games.
3. The game menu offers resume, new game, player records, illustrated rules, and return to catalog.
4. New-game setup selects or creates two local players. Board games also use their ink colors, and
   games with variants ask for board size or starting-spot count. Hangman instead hands the device
   to one player for private word entry.
5. Both players share the board and see player-facing turn and result information.
6. A finished match is saved to game-specific history. Players may inspect the final state, rematch,
   or return to the game menu; board games with move histories also offer latest-match replay.

### Shipped game matrix

| Game         | Current variants      | Core win condition                      | Notable rules and interaction                                                                                 |
| ------------ | --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Dots & Boxes | 4×4 or 5×5 dots       | Claim the most boxes                    | Draw orthogonal edges; completing a box grants another turn; a random player starts                           |
| Tic-Tac-Toe  | Fixed 3×3 grid        | Complete three marks in a line          | X is assigned randomly in the first round; rematches swap X and O; draws and pair-session scores are tracked  |
| Hex          | 7×7 or 9×9 board      | Connect the player's two assigned sides | No draws; includes the pie-rule swap decision after the opening move and highlights the winning path          |
| Sprouts      | 2 or 3 initial spots  | Make the last legal curve               | Curves may not cross or pass through another spot; spots have three lives; a new spot is added to every curve |
| Hangman      | Words of 3–12 letters | Guess the word before eight errors      | One player privately enters a Spanish word; the other uses an on-screen alphabet; proposer roles alternate    |

### Shared systems already implemented

- Hash-based routes suitable for static hosting and deep links.
- A catalog and namespaced menu, setup, play, rules, results, and player routes for every game.
- Local player profiles with remembered ink preferences.
- Game-specific active state, completed state, history, statistics, and rankings.
- Resume after refresh, restart confirmation, rematch, and read-only completed boards.
- Replay of the most recently completed board-game match with step, play/pause, restart, and speed
  controls.
- Shared result cards, game options, and in-game ink selection where the game uses player ink.
- A shared-device secret-word handoff for Hangman with press-and-hold reveal, a screen keyboard,
  alternating proposer roles, and no secret words retained in history.
- English and Spanish copy with automatic browser-language selection.
- System, light, and dark themes; sound, ambience, vibration, and setup-skip preferences.
- Keyboard-accessible controls, accessible names, reduced-motion handling, and responsive layouts.
- Versioned local persistence and migration from the original Dots & Boxes storage format.
- Installable, offline-capable PWA output with a generated service-worker cache list.
- Data export. Import, accounts, and cross-device synchronization are not implemented.

### Current technical shape

The app is a framework-free Vite project using ES modules and browser APIs. Pure game models live
outside DOM rendering and have Node-based unit tests. A registry supplies catalog metadata, while
each game module supplies its model and views. Global settings and profiles are shared, but active
and historical game data are stored per game.

Some orchestration is still centralized in `src/main.js`, and Dots & Boxes retains compatibility
code under `src/game/`. Hangman's addition confirmed that another game still requires coordinated
edits across routing, state, controller branches, views, localization, and tests. Adding several more
games without first tightening the module boundary would increase that duplication.

## 5. Current risks and gaps

### Product and rules risk

- **Sprouts can end prematurely.** Its finite automatic path generator is also used to decide
  whether a legal move remains. A legal freehand route can exist even when that generator cannot
  find one. `SPROUTS_LEGAL_MOVE_PLAN.md` contains the confirmed failure and proposed correction.
- Browser automation is strongest for Hex. The other four games have extensive model and
  rendered-view tests, but do not yet have an equivalent deterministic end-to-end matrix.
- The rules and interfaces have been reviewed technically, but first-time-player validation should
  continue, especially for Hex, Sprouts, and Hangman's shared-device privacy handoff.
- Hangman communicates remaining errors but does not yet add progressive near-loss tension beyond
  completing the drawing. Sound, visual emphasis, haptics, and a short suspense beat are candidates
  for a focused accessible prototype; a real-time countdown is not part of the current rules.

### Collection scalability risk

- A new game currently requires edits across the registry, router, store normalization, main
  controller, setup flow, translations, statistics, and tests.
- Shared behavior exists, but there is not yet one explicit game-module contract or one reusable
  acceptance suite that every game must pass.

## 6. Scope boundaries

### In scope

- Deterministic local two-player games traditionally played with pencil and paper.
- Hidden-information games only when a tested shared-device handoff protects the private state.
- Short illustrated rules, local profiles, local statistics, rematches, and latest-match replay.
- Phone-first responsive play with tablet and desktop support.
- Offline use and static deployment.
- English and Spanish for every shipped feature.

### Not currently in scope

- Online multiplayer, matchmaking, chat, or cloud accounts.
- Computer opponents or difficulty levels.
- Monetization, advertising, virtual currency, or progression systems.
- User-generated rules, boards, or public content.
- A historical replay library or replay sharing.
- Games whose secret information cannot be protected by a practical shared-device handoff.

These are boundaries, not permanent prohibitions. A future proposal must explain how it supports the
product vision and what complexity it adds before changing them.

## 7. Requirements for adding a game

A candidate belongs in this collection when it satisfies most of these criteria:

1. It is recognizably a paper-and-pencil game, or translates naturally to the notebook metaphor.
2. Two local players can complete a satisfying round on one shared screen.
3. Its complete rules can be taught in a short illustrated guide.
4. Its state and legal moves can be represented by a pure, deterministic model.
5. The board remains usable at a 360 px-wide mobile viewport and in short landscape orientation.
6. It can be operated by touch and keyboard without requiring color alone.
7. It works fully offline and does not require copyrighted content or a server.
8. It adds a meaningfully different decision pattern rather than only reskinning a shipped game.
9. Its rule-checking and end condition can be tested with high confidence.
10. Its ongoing maintenance cost is proportional to the value it adds to the catalog.

### Required game-module capabilities

Before catalog expansion accelerates, define a documented adapter contract. A game should provide,
directly or through shared helpers:

- catalog metadata and route slug;
- default per-game store shape and normalization;
- new-game setup steps and supported variants;
- pure model creation, hydration, legal action, restart, completion, and replay reconstruction;
- menu, play, rules, results, history, ranking, and player-detail rendering as applicable;
- localized strings and accessible action names;
- a compact history summary separate from the full active/completed state;
- unit, hydration, rendered-view, route, persistence, and browser acceptance coverage.

Not every game needs an artificial score or ranking formula. The adapter should allow a game to opt
out of a shared feature when that is more faithful to its design.

### Definition of done for a new game

- Rules and edge cases are documented before UI implementation.
- The pure model covers legal and illegal moves, all results, restart, and hydration.
- Active play, completed results, rematch, and history survive refreshes. Latest-match replay is
  required when the game's actions produce a meaningful replayable sequence.
- Player names and ink preferences integrate with existing profiles without corrupting other games.
- All visible copy is available in English and Spanish.
- Touch, keyboard, screen-reader naming, reduced motion, and non-color cues are verified.
- Light/dark, portrait, short landscape, and supported variants pass visual checks.
- Offline production build works and the service-worker tests pass.
- The entire repository passes tests, lint, formatting, build, and the shared browser smoke suite.
- The GDD current-state table and README are updated in the same change.

## 8. Expansion roadmap

This roadmap describes decision gates, not promised release dates.

### Phase 0 — Stabilize the five-game collection

1. Correct Sprouts legal-move discovery so an uncertain search cannot award a false win.
2. Add deterministic browser smoke flows for Dots & Boxes, Tic-Tac-Toe, Sprouts, and Hangman, then
   retain the deeper Hex matrix as game-specific coverage.
3. Finish separating Dots & Boxes compatibility code from collection-level code.
4. Keep current documentation synchronized and verify first-time-player comprehension for all five
   guides.

**Exit gate:** all five games have trusted end conditions and a shared cross-game browser baseline.

### Phase 1 — Make the collection cheaper to extend

1. Specify the game adapter and route metadata instead of expanding controller switch statements.
2. Extract repeated setup, resume, result, replay, history, color, and persistence orchestration.
3. Add a reusable conformance test that each registered game must satisfy.
4. Document a small game scaffold and contributor checklist.

**Exit gate:** a minimal test module can be registered without editing unrelated game-specific
branches throughout the app.

### Phase 2 — Validate and build the sixth game

Use a paper prototype and a thin model spike before committing to full presentation work. Evaluate
at least two candidates against the criteria above, observe several shared-device play sessions, and
select only one for production.

Suggested candidates for discovery:

| Candidate              | Why it fits                                                                                              | Main question before selection                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| SOS                    | Familiar grid drawing, scoring, and extra turns create a useful bridge from Dots & Boxes and Tic-Tac-Toe | Does it feel distinct enough, and which standard scoring variant should be canonical? |
| Gomoku / Five in a Row | Very simple rules and model; offers deeper placement strategy on a larger grid                           | Can a useful board remain readable and easy to target on a phone?                     |
| Sim                    | Short connection game with a compact rule set and no hidden information                                  | Is it familiar and legible enough to earn a permanent catalog position?               |
| Ultimate Tic-Tac-Toe   | Reuses a familiar foundation while adding spatial strategy                                               | Is it too close to an existing game, and can nine nested boards work on mobile?       |

Hangman shipped as the fifth game on December 12, 2026, after demonstrating that its private-word
handoff works on one shared device. SOS remains the best first prototype for a sixth game because it
exercises reusable scoring and extra-turn behavior without requiring freehand geometry. This is a
recommendation for validation, not an implementation commitment.

**Exit gate:** the selected game has a validated ruleset, mobile interaction prototype, pure model,
test plan, localization inventory, and explicit acceptance criteria.

### Phase 3 — Establish a sustainable release rhythm

Before the sixth game ships, review Hangman play feedback and the maintenance cost of supporting five
different flows. Prefer alternating between small, familiar additions and deeper games; avoid
releasing several complex geometry games back to back. Each release should improve shared
infrastructure or prove that the infrastructure already handles the new rules cleanly.

### Catalog management: hide and reorder games

**Status:** Future idea, not implemented. **Priority:** Low.

#### Goal and decision gates

Let players choose which games appear in the catalog and in what order. With nine games, individual
titles are easy to find, and **Continue** already covers the most common return path. Maintaining
catalog preferences also adds work each time a game is introduced.

Revisit the idea when any of the following applies:

- The collection grows into the 12–15 game range.
- Families or teachers use the app and want to show only selected games.
- Players ask for the feature.

#### Phased scope and access

- **Phase 1:** Hide, show, and restore games. The **Games** row under **Settings → General** uses
  the description “Show or hide games” and opens a dedicated screen.
- **Phase 2:** Reorder games. Update the description to “Show, hide and reorder the catalog”.

#### Games screen

- Give each game a row with its icon, name, status, and a checkbox that controls visibility.
  Hidden games stay in the list, appear dimmed, and show “Hidden”.
- In Phase 2, drag from the dotted handle to reorder a game. Activating the handle reveals
  **Move up** and **Move down** controls as an accessible alternative.
- **Restore default list** shows every game in registry order. Ask for confirmation before
  restoring, and disable the control when visibility and order already match the defaults.
- Apply and save changes immediately.

#### Behavior and persistence

- Hiding a game preserves its matches, scores, and settings. If it has a match in progress,
  tell the player that the match was saved and show “Hidden · game saved” in its row.
- Keep at least one game visible.
- **Continue** uses the most recently played unfinished match among visible games. If no visible
  game has an unfinished match, omit the card.
- Restoring the default list changes only visibility and order.
- A game introduced in an update appears visible at the end of the list.
- Include the preference in data exports and imports. Older data without the preference uses the
  original catalog order with all games visible.

#### Out of scope

- Catalog search, categories, and filters.
- Editing the list by long-pressing a catalog card.
- Password protection or parental controls.

#### Acceptance criteria

- Visibility and order changes, including restoring defaults, survive closing and reopening the app.
- Showing a hidden game again preserves its saved match and scores.
- The full flow is usable with a keyboard and a screen reader.
- The flow works in every supported language, theme, and paper style, including on narrow screens.

#### Layout references

These mockups guide layout. The final screen uses the app’s typography, icons, and borders.

- [Settings with the Games row under General](docs/images/settings-games-row.png).
- [Games screen with visibility checkboxes, reorder handles, and the restore control](docs/images/games-screen.png).

#### Open questions

- Should hidden games appear in collection-wide statistics or scores if those are added? The app
  currently tracks scores by game.
- Should the two phases ship together or separately?
- Hiding is defined for the catalog and **Continue**. Should hidden games still appear in the
  in-game **Switch game** picker and open through direct links? The picker currently lists all
  available games, and direct links resolve independently of the catalog.
- **Continue** currently uses a local play-recency list. With no matching recency entry, it uses
  the first unfinished game in registry order. That recency list is separate from the exported data.
  After an import or with no recorded recency for any visible unfinished match, should the app keep
  that fallback or store recency with the backup to preserve “most recent” across devices?
- Should the GDD’s current-state sections be refreshed when this idea is revisited? The shipped
  matrix and expansion milestones still describe five games, and the GDD lists import as pending.
  The registry now has nine games, and Settings already imports validated JSON after confirmation.

#### Code areas affected

- `src/screens/static.js`, `src/router.js`, and `src/main.js` for the Settings entry, the dedicated
  screen, and its navigation and interactions. `src/i18n.js` and `style.css` cover localized copy
  and the responsive controls across themes and paper styles.
- `src/games/registry.js` provides game IDs and default order. `src/screens/catalog.js` renders
  the resulting list, and `src/state/game-navigation.js` supplies active matches and play recency.
  `src/game/game-picker.js` provides shared icons and owns the in-game picker.
- `src/state/app-store.js` handles persisted settings and per-game data. `src/state/data-transfer.js`
  handles JSON export, import validation, and compatibility with older backups.

## 9. Success measures

The app does not currently use analytics, and it should not add tracking casually. Product
validation can begin with privacy-preserving observation and opt-in feedback.

### Quality measures

- No known incorrect winners, lost active games, or incompatible storage migrations.
- Every registered game passes the shared model, route, persistence, accessibility, and browser
  acceptance suites.
- Production build and offline launch remain reliable after each catalog addition.

### Experience measures

- A new pair can reach a playable board in under one minute without verbal assistance.
- First-time players can explain legal moves, extra-turn rules, and the win condition after reading
  the in-app guide.
- Both players can operate the game from their side of a small shared device.
- Returning players recognize their profiles, ink colors, active match, and recent results.

### Portfolio measures

- Every new game adds a distinct mechanic or play pattern.
- Shared code grows more slowly than the game count.
- Adding a game does not regress existing histories, routes, or offline behavior.

## 10. Open design decisions

- Should the catalog eventually group games by duration, familiarity, or mechanic?
- Should rankings remain game-specific, or should the collection offer a neutral activity summary
  without inventing a cross-game competitive score?
- How many games can the current catalog present before search or filtering becomes necessary?
- Should a future game support more than two local players, and how would orientation and profile
  setup change?
- Is data import worth adding before the persistence schema changes again?
- Which variant policy should the collection use when a game has several equally common rulesets?

Resolve these through prototypes and player observation when a concrete game or scale threshold
makes the decision necessary.

## 11. Document maintenance

Treat this file as the product-level source of truth for what the collection is and how it expands.
Update it when a game ships, a scope boundary changes, a major shared system is introduced, or a
known correctness risk is resolved. Keep detailed implementation plans in focused plan files and
keep release-specific task ordering in `ROADMAP.md`; do not duplicate their full contents here.
