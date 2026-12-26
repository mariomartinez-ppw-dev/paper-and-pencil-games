# Adding or changing a game

Use the existing notebook screens and controls. Get approval before introducing an exception to
these conventions, including changes to a shared component that affect other games. The product
requirements are in [GDD.md](../GDD.md), and the repository commands and browser setup are in
[AGENTS.md](../AGENTS.md).

## Catalog and setup

- Register the game in [the registry](../src/games/registry.js) with a stable ID, entry path,
  localized description key, and the name and ink fields it actually uses.
- Add its drawing once in [the game picker](../src/game/game-picker.js). Match the small,
  monochrome notebook illustrations. The catalog, Continue card and Switch game use
  `renderGameIcon`. Use the same helper anywhere else the icon is needed.
- Write a short description about what players do. Add English and Spanish copy to
  [i18n.js](../src/i18n.js). Keep the standard catalog card and Switch game button.
- Add the hash routes in [router.js](../src/router.js) and connect them in
  [main.js](../src/main.js). Use `renderGameMenu` from [menu.js](../src/screens/menu.js) for New
  game, Resume when there is an active match, Options, Players, How to play and the return to the
  catalog. Use the shared player setup, including its skip preference.

## How to play

Use `renderIllustratedRules` from [rules.js](../src/screens/rules.js) for a short objective and a
sequence of illustrated cards. Supply one action or outcome per card, an illustration, a heading and
a concise explanation. Keep the localizable text outside the illustration so it remains readable
and accessible. Paper Soccer and Racetrack show this template.

## Match screen

- Use the app margins and the existing board container. Size the board from its allotted width and
  height, preserving the geometry. Reserve space for the player panels and tools so turn feedback
  and the result leave the board in the same place.
- For shared boards, use `renderPlayerPanel` from [shared-view.js](../src/game/shared-view.js) and the
  shared active border and ink selector when the game uses ink. Use the localized `game.yourTurn`
  and `game.waiting` labels. Put extra counts in the panel's trailing slot and keep feedback
  separate from the turn label.
- At the top of a shared board, use the existing 180° orientation for the second player. Use
  `faceTop` when the pause dialog should face that player. Consider both orientations for messages,
  result actions and keyboard focus.
- Use `renderGameOptionsControl` from [view.js](../src/game/view.js), with the standard one-line
  Pause game button below a shared board. Hangman and Sea Battle use the existing compact trigger
  where their keyboard or fleet layout needs it. Both trigger variants open the shared dialog.
- Register the game in the existing restart flow. Detect progress, provide a localized warning,
  and use `renderRestartConfirmation` for both players' approvals. Keep playing cancels the
  request. After both approvals, reset the match while keeping its setup and saved history.
- Keep game rules independent of the DOM. Give touch, mouse and keyboard equivalent ways to
  activate legal moves and make focus visible. Use a shape, text or other cue alongside color.

## Saved matches, sound and results

- Normalize a game-specific store section in [app-store.js](../src/state/app-store.js) and validate
  it in [data-transfer.js](../src/state/data-transfer.js). Preserve the active match across routes
  and reloads. Keep history entries separate from the full completed match, and call
  `completeGameStore` from [controller.js](../src/game/controller.js) when the result is final.
- Use the [audio service](../src/services/audio.js) and the per-game sound option in the shared
  options dialog. Honor global mute and the saved preference.
- Use `renderResultDialog` and its player-facing controls for View final board, Rematch and Menu.
  Use the shared replay controls and [replay reconstruction](../src/game/replay.js) when the game
  has a replayable move history. Return focus to a meaningful control on close. Keep the matched
  players and ruleset for a rematch and apply that game's starting-player rule.

## Final checklist

- [ ] The game is reachable from all catalog and pause entries. Its icon, description and
      illustrated rules are present in both locales.
- [ ] Both players can complete a match using touch and keyboard. Check color contrast, visible
      focus, reduced motion, and the 180° view.
- [ ] Check 320 × 568, 320 × 480, 390 × 844, short landscape and desktop in light and dark themes.
      The live board fits on supported screens without page or app scroll. Check long player names,
      and confirm the board stays put between active play and the final-board view.
- [ ] Resume after refresh and after switching games. Verify cancellation and both restart
      approvals, preserved settings and history, the result, replay where applicable and rematch.
- [ ] Run tests for rules and hydration, the registered-game browser checks (`npm run qa:games`), lint, format check
      and the production build. Check that offline assets work.

The shared browser check enforces zero live-screen scroll for all eight games at 390 × 844. For
shipped games with measured overflow at shorter portrait sizes, it guards the existing measurements
against regressions. Racetrack uses zero-scroll limits on those sizes as well. Dialogs and rules
pages have their own scrolling areas and are outside the live-board measurement.
