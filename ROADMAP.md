# Product Roadmap and Promotion Notes

This document captures future ideas without treating them as approved implementation work. Every
item must be analyzed and validated before code changes begin.

## Working principle

For each initiative:

1. State the user problem and the intended audience.
2. Review the current behavior and any relevant data or technical constraints.
3. Compare at least two solutions, including the option to make no change.
4. Consider accessibility, mobile layout, offline behavior, privacy, localization, and storage.
5. Define a small prototype or test when uncertainty is material.
6. Validate the idea with players rather than relying only on internal preference.
7. Agree on acceptance criteria and regression coverage before implementation.
8. Implement, test both board sizes and themes, and review the result.

An idea moves into implementation only after its questions and validation method are resolved.

## Current priorities

Reviewed on December 17, 2026. These are the active product and engineering follow-ups; the sections
below retain completed decisions as historical context.

### 1. Prototype near-loss tension in Hangman

**Status:** Proposed from player feedback; design and implementation remain pending.

**Audience and problem:** Hangman already shows the remaining-error count and progressively completes
the drawing, but players report that the final guesses do not feel markedly more tense than earlier
guesses. The goal is to heighten anticipation without introducing a timer or changing the rules.

**Options to compare:**

- An adaptive low-volume music or sound layer that begins with two errors remaining and intensifies
  for the final chance.
- A distinct wrong-guess sound and optional vibration pattern near the limit.
- A visible “last chance” state plus subtle drawing or paper motion, with a static reduced-motion
  equivalent.
- A short suspense pause before revealing the next drawing part.
- No change beyond clearer remaining-error copy.

The first prototype should combine no more than two channels, remain understandable without sound or
color, respect sound, vibration, and reduced-motion preferences, and stop immediately after a correct
guess, completion, route change, or hidden tab. Avoid looping effects that become irritating and do
not add a real-time countdown.

**Validation:** Test the last two errors in English and Spanish, light and dark themes, portrait and
short landscape layouts, keyboard operation, muted sound, disabled vibration, and reduced motion.
Ask players whether the ending feels tenser without becoming stressful or obscuring the word and
keyboard.

### 2. Correct Sprouts legal-move discovery

**Status:** Confirmed correctness defect with an implementation plan in
`SPROUTS_LEGAL_MOVE_PLAN.md`.

The current finite path search can fail to find a legal exterior curve and incorrectly treat that
uncertainty as proof that the match has ended. Implement the endpoint-aware fallback search and
three-state result described in the focused plan before considering Sprouts' end condition trusted.

### 3. Establish a shared browser baseline

**Status:** Hex has a deterministic 85-assertion Chromium matrix. Dots & Boxes, Tic-Tac-Toe,
Sprouts, and Hangman still need smaller deterministic smoke flows covering start, resume, completion,
rematch, settings, and responsive shared-device interaction.

### 4. Reduce the cost of adding another game

**Status:** Pending. Hangman shipped successfully but required coordinated branches across the
registry, router, persistence, controller, views, localization, statistics, and tests.

Define the game adapter, extract repeated orchestration, add a registration conformance suite, and
finish the Dots & Boxes namespace migration before committing to a sixth game.

## Optional follow-up

The shared pencil effects can be extended to Hex and Sprouts after approval. The handoff describes
the proposed Hex stone shading and Sprouts dot reveal, their integration points, and validation.
[Hex and Sprouts pencil effects](HEX_SPROUTS_PENCIL_PLAN.md)

## Completed foundation work

### 1. Establish the Paper & Pencil Games catalog

**Status:** Implemented and visually validated on December 5, 2026.

**Implemented behavior:** The product now presents itself as **Paper & Pencil Games**. The welcome
screen opens a localized game catalog where **Dots & Boxes — La Hormiguita** is available and
**Tic-Tac-Toe — Three in a row / Tres en raya** is available beside Dots & Boxes. Global Settings and
Credits live in the catalog, while each game has its own resume, setup, players and scores, and rules
screens.

Hash routes are namespaced below `#/games/dots-and-boxes`, with redirects from the previous routes so
saved links continue to work. The application store is versioned and separates global settings and
player profiles from per-game state. Existing `dots-notebook-v1` data migrates automatically to
`paper-pencil-games-v1` without deleting the legacy key, preserving active and completed games,
history, preferred colors, language, theme, sound, ambience, and vibration settings.

A game registry now supplies catalog metadata and exposes both games through game-specific modules.
Exported data uses the complete versioned application schema rather than a Dots-only history file.
The PWA manifest, cache name, package metadata, documentation, English and Spanish copy, and credits
follow the new product identity.

**Validation completed:** Automated coverage verifies the catalog, localization, canonical and
legacy routes, player identifiers, clean defaults, migration, preference preservation, and current
store precedence. The complete 63-test suite, ESLint, Prettier check, and production build pass.
Browser validation covered desktop and mobile layouts, light and dark themes, keyboard navigation,
legacy-route redirects, the migrated store, and the Dots & Boxes setup flow. The active-game and
in-progress status labels were also verified in the two-column desktop layout.

### 2. Add Tic-Tac-Toe

**Status:** Implemented and visually validated on December 5, 2026.

**Implemented behavior:** Tic-Tac-Toe is a complete local two-player game with its own namespaced
routes, menu, setup, pure game model, playable view, illustrated rules, history, rankings, and player
details. It reuses the application's global player profiles, preferred ink colors, language, theme,
sound, ambience, vibration, export, and offline behavior.

X always moves first. The first round assigns X randomly, and each rematch swaps X and O so the other
player starts. The model accepts only empty cells, detects all eight winning lines, identifies draws,
blocks play after completion, and restores active or completed games after refresh. The fixed 3 × 3
grid uses slightly irregular hand-drawn paths; centered SVG marks do not resize cells, and the winning
line uses the winner's ink color.

The shared-device layout keeps one player panel oriented toward each side of the phone. Panels show
the current symbol, turn state, and labeled session wins, with session draws beside the board. A
pair's score survives refreshes, leaving the game, new rounds with the same profiles, and rematches;
changing either player starts a fresh pair score. Every completed round remains in game-specific
history even when the current pair changes.

During an active round, either player can open the same player-facing ink palette used by Dots &
Boxes. Both palettes may remain open, the rival's color is unavailable, and changing ink immediately
recolors existing marks and the active-turn border. The preference persists for refreshes, rematches,
and future setup. Completed rounds remain read-only.

The final board remains visible beneath a mirrored result dialog. Each side receives its own win,
loss, or draw message plus actions to inspect the board, start a rematch, or return to the Tic-Tac-Toe
menu. Setup Back actions remain inside the correct game. All controls expose localized accessible
names, support keyboard activation, and preserve meaning without relying on color alone.

**Validation completed:** Automated coverage verifies initial assignment, turn alternation, every
winning line, draws, invalid moves, hydration, routes, setup navigation, session alignment by player
ID, separated statistics, escaped names, localized rules, read-only results, hand-drawn board markup,
and in-game color selection. The complete 63-test suite, ESLint, Prettier check, and production build
pass. Browser inspection covered 402 × 864 portrait and 740 × 360 short landscape, light and dark
themes, English and Spanish, keyboard play, refresh persistence, rematch symbol swapping, history,
both color palettes open together, final-board inspection, and setup Back navigation. The browser
console reported no errors or warnings.

**Current scope:** No sets, computer opponent, undo, accounts, or cross-device synchronization.

### 3. Internationalization

**Status:** Implemented on December 3, 2026; visual acceptance completed by the product owner.

**Implemented behavior:** The app supports English and Spanish through dependency-free translation
catalogs. The initial language follows the browser, with English as the fallback. Settings provides
automatic, English, and Spanish options; manual choices persist, and language changes apply without a
page reload. Dates, numbers, plurals, colors, game messages, confirmations, and accessibility labels
follow the active language.

Player-entered names and decorative notebook text are never translated. New automatic player names
adapt between **Player 1/2** and **Jugador 1/2**, while legacy names remain unchanged because their
origin cannot be identified safely. The **Dots & Boxes** brand and hash routes remain language
independent.

**Validation completed:** Automated coverage verifies browser-language resolution, fallback behavior,
localized messages, plural forms, dates, automatic player names, user-entered names, and legacy store
compatibility. The complete Node test suite, ESLint, Prettier check, and production build pass. The
product owner completed the visual inspection.

### 4. Improve “How to Play”

**Status:** Implemented and visually validated on December 3, 2026; validation with first-time players
remains pending.

**Audience and problem:** This must work both for someone who has never played and for someone who
remembers the game but has forgotten a rule. The previous paragraph stated the rules correctly, but
asked the player to imagine a board, a completed fourth side, and an unchanged turn without showing
any of them.

**Research:** Other implementations repeatedly emphasize the same small set of ideas. Peabody gives a
short numbered explanation and then restates the complete rules beside the playable board. Limestone
Games keeps a one-sentence rule beside the game and offers an optional tutorial mode that highlights
a move and explains it. Playboard uses a five-step lesson on the real board, asking the learner to
claim boxes and answer who won. The latter two continue into strategy, but their useful lesson for
this app is to demonstrate a rule on a board instead of adding more prose. Reference rules also
confirm that the essential sequence is: draw one orthogonal line between adjacent dots, claim a box
with its fourth side, take another turn, and win by claiming the most boxes.

Sources reviewed:

- [Peabody: Dots and Boxes](https://games.peabody.kids/dots-and-boxes)
- [Limestone Games: Dots & Boxes](https://limestonegames.com/connect-dots/)
- [Playboard: interactive rules lesson](https://playboard.gg/en/dots-and-boxes/learn/rules)
- [Dots and Boxes rules reference](https://en.wikipedia.org/wiki/Dots_and_boxes)

**Scope decision:** Explain only the rules. Do not teach safe moves, third-side avoidance, chains,
sacrifices, or other strategy. A player should understand how to play before being told how to play
well.

**Options compared:**

| Option                           | Strengths                                                                                                           | Risks                                                                                                                           | Decision                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Static illustrated guide         | Fast to scan, easy to localize, works offline, and has the simplest keyboard and screen-reader behavior             | A still image makes the extra-turn sequence less obvious and can become cramped on a phone                                      | **Selected for its simplicity and fit with the paper game** |
| Step-by-step interactive example | Teaches by doing, can make the box fill and retained turn immediately visible, and stays separate from a real match | Needs careful focus, instructions, reset behavior, and reduced-motion support                                                   | Rejected as unnecessary for rules this simple               |
| First-game tutorial              | Teaches in context without a separate visit to the guide                                                            | Interrupts two people who may already know the game, complicates resume and persistence, and makes skipping or replaying harder | Do not use for the first version                            |

**Implemented behavior:** **How to Play** now opens with the short reminder “Join the dots, close the
boxes, and take another turn!” and presents three illustrated rules: draw one orthogonal line between
adjacent dots, close a box and play again, and finish with more boxes than the other player. The
Spanish version follows the same structure.

The miniature SVG boards reuse the app's irregular dots, curved pencil lines, player colors, paper
background, and theme variables. Player marks accompany color, and the complete rule remains in text,
so the decorative diagrams do not carry information alone. The guide has no tutorial state, saved
progress, strategy advice, animation, external image assets, or effect on a match.

**Validation completed:** Automated coverage verifies all three rules, localized copy and player
marks, the absence of playable board controls, and the back action. The full test suite, ESLint,
Prettier check, and production build pass. Browser inspection covered English and Spanish, light and
dark themes, 360 × 740 portrait, 740 × 360 landscape, and 1280 × 800 desktop layouts. The landscape
layout was compacted so the complete guide and back action remain visible without scrolling. Keyboard
focus and activation of the back action were also verified.

**Validation remaining:** Test the guide with at least three people who do not remember the rules. Do
not explain the rules aloud. Ask each person to draw a legal line, identify who owns a completed box,
say whose turn comes next, and explain how the winner is chosen. The guide succeeds when every
participant can complete those four tasks without outside help.

### 5. Improve the end-of-game experience

**Status:** Shared results refined and visually validated on December 5, 2026.

**Implemented behavior:** Dots & Boxes and Tic-Tac-Toe now use the same result-dialog renderer and
the same in-game color-selector renderer, while supplying game-specific scores and actions. The
completed board remains visible with both player panels and compact **Show result** controls. Each
player receives a separate paper result card oriented toward their side, with a win, loss, or draw
message and **View final board**, **Rematch**, and **Menu** actions. Repeated player identity, ink, and
symbol details were removed from the cards because that context remains visible in the player panels.

Dots & Boxes presents the final scores. Tic-Tac-Toe presents session wins and session draws without
repeating counts inside the labels. The cards are smaller than the previous modal and sit close to
their respective player sections while leaving a central strip of the final board visible. Portrait
and short-landscape layouts preserve clear space between the two cards and avoid covering player
names or scores.

After the final move, the unobscured board remains visible for one second. Both cards are then dealt
simultaneously from below each player's perspective: the lower card moves up from the bottom edge and
the upper card moves down from the top edge. They settle with independent random inclinations between
0.8° and 2°, always in opposite directions. Reduced-motion preferences still remove the animation.
The reveal timer is cancelled when a new game or rematch starts and verifies the identity of the game
that scheduled it, preventing a stale callback from redirecting a later match.

The duplicated controls share one result state, and the first activation wins if both players act at
once. The completed board is read-only, including after refresh. Pressing `Escape` reveals the board
and restores focus to the compact control for the active side. Reopening the result focuses that
side's **View final board** action.

**Validation completed:** Rendered-output regression coverage verifies the preserved final board,
escaped player names, complementary win/loss and draw messages, localized game-specific scores,
duplicated actions, opposite card inclinations, and the absence of active board and game-option
controls. The complete 63-test suite, ESLint, Prettier check, and production build pass. Playwright
inspection covered portrait and short-landscape positioning, simultaneous opposite-edge entry,
random tilt bounds, spacing from both player panels, keyboard-accessible actions, and final-board
inspection. Permanent automated browser coverage remains part of the **Expand Playwright browser
coverage** follow-up.

### 6. Refine the Hex winning-path animation

**Status:** Implemented and visually validated on December 7, 2026.

**Implemented behavior:** The move that completes a Hex connection keeps the existing black
last-move outline. The winning-path reveal begins at that decisive cell and travels toward both
connected borders at 160 ms per step. Each reached hexagon takes the winner's ink color and remains
highlighted after the animation finishes. Other stones in the winning path blend into the highlighted
cells without introducing white rings.

The board holds winning cells in their paper color during the two preparation frames used to restart
the animation, preventing the complete path from flashing before the outward reveal begins. Opening
the final board again replays the same trace without retaining completed compositor animations.
Reduced-motion preferences skip the trace and present the completed highlighted path immediately.

**Validation completed:** Rendered-output coverage verifies that delays originate at the decisive
cell and reach both ends of a seven-cell path. The complete 77-test suite, ESLint, Prettier check, and
production build pass. The deterministic Hex browser matrix passes 85 assertions across desktop
light, mobile dark, short-landscape swap, winning-path/rematch, and shared result-dialog flows. It
also verifies animation cleanup and the persistent final color of every path cell.

### 7. Add Hangman

**Status:** Implemented and refined December 12–14, 2026.

**Implemented behavior:** Hangman is the fifth local two-player game in the catalog. One player uses
a private, player-facing entry screen to choose a 3–12 letter Spanish word, with press-and-hold reveal
and an on-screen alphabet that prevents accidental system-keyboard exposure. The other player guesses
from the shared play screen. New games allow eight errors; legacy six-error rounds remain compatible.
Rematches alternate the proposer so both players receive each role.

The game supports resume after refresh, game options, rematch, localized rules, mirrored result
cards, player history, rankings, automatic player names, English and Spanish UI, and responsive
portrait and short-landscape layouts. History stores word length and error count without retaining
the secret word. The final drawing includes a loss expression, while the completed word remains
visible behind the result flow.

**Validation completed:** Model, hydration, route, persistence, rendered-view, localization, history,
and result-state coverage are automated in the Node suite. Focused visual refinements addressed word
entry, turn orientation, mobile layout, result flow, loss animation, and shared game options.

**Follow-up:** The near-loss tension prototype is now an active priority above. Hangman also needs a
deterministic browser smoke flow as part of the shared baseline.

## Further product ideas

### Remember each player's preferred ink color

**Status:** Implemented and technically validated on December 5, 2026; validation with returning pairs
remains pending.

**Audience and problem:** Returning players reasonably expect their usual ink to follow their profile.
Currently, a new setup restores colors by Player 1/Player 2 position, so entering a different saved
player's name does not restore that person's last color.

**Options compared:** Keeping colors attached to positions is simple but makes saved profiles feel
incomplete. Asking both players to choose every time is explicit but adds repeated setup work. The
selected approach stores a preferred color on each local player profile and preselects it when that
player is recognized.

**Intended behavior:** A clean installation continues to start with red and blue. Explicitly choosing
a color during setup or an active match updates that player's preference. If both players prefer the
same color, Player 2 receives an available alternative for that match without changing either saved
preference; a later explicit choice does update the preference. Restarts and rematches retain the
effective match colors.

Legacy profiles infer their preference first from the last setup and then from their most recent
history entry. Historical, active, and completed matches keep their recorded colors unchanged. The
feature remains local, offline, and independent of language, and adds no new controls or profile
details.

**Validation completed:** Automated coverage verifies clean defaults, legacy inference, profile
recognition, temporary conflict resolution, and duplicate-profile protection. The complete Node test
suite, ESLint, Prettier check, and production build pass. Browser validation in Firefox confirmed that
colors follow saved profiles between positions, an explicit setup change updates the recognized
profile immediately, and the selected state survives reload in mobile and dark-theme conditions.

**Validation remaining:** Ask returning pairs whether their expected color appears and whether a
same-color conflict is understandable without explanation. The feature succeeds when both players
recognize their usual ink and understand that an alternative applies only to the current match.

### Reset a game from inside the match

**Status:** Implemented on December 3, 2026.

**Implemented behavior:** **Restart match** appears as a destructive action at the end of Game Options
after at least one line has been played. It remains hidden on an empty board and disappears again after
a restart. Selecting it opens an in-app confirmation that presents one approval control toward each
player's side; both players must confirm before the board is cleared. Either player can cancel without
changing the match.

A restart preserves the players, colors, board size, starting player, and application settings. It
clears all lines, captured boxes, scores, streak state, and completion state, and it does not add the
abandoned board to match history. Starting a new setup remains a separate action from the main menu.

**Validation completed:** The game model and rendered empty/non-empty states have automated regression
coverage. The complete Node test suite, ESLint, Prettier check, and production build pass. A manual
visual inspection was completed by the product owner. Browser automation remains a separate
engineering follow-up under **Expand Playwright browser coverage**.

### Change player colors during a match

**Status:** Implemented on December 4, 2026.

**Implemented behavior:** During an active match, each player panel now presents its ink color as an
accessible control. Selecting it opens a player-oriented floating palette without pausing the match.
Both players may keep their palettes open at the same time, the opponent's active color is excluded, and
the first processed selection wins if both players reach for the same available color. The application
rechecks the choice before applying it so both players can never share a color.

Changing ink recolors all Dots & Boxes lines and boxes, or every Tic-Tac-Toe symbol, already claimed by
that player because board ownership remains attached to the player rather than to a stored color. The
selection persists for the active game, rematches, and the next setup, while completed games remain
read-only. Light inks use dark player marks and dark inks use light marks so captured boxes remain
legible.

The palettes reuse the result card's paper surface in light and dark themes. They open toward their
owner's panel to preserve more of the board, stay above board dots and lines, provide an explicit close
control, and retain their player-facing orientation in portrait and short landscape layouts.

**Validation completed:** Rendered-output regression coverage verifies that the selected color remains
available, the opponent color is absent, the open player panel receives the correct stacking layer, the
close action is accessible, and light ink receives a dark box label. The complete Node test suite,
ESLint, Prettier check, and production build pass. Browser inspection covered both palettes open together
in Dots & Boxes and Tic-Tac-Toe at 402 × 864 portrait, plus the Dots & Boxes 740 × 360 landscape layout,
including persistence, closing without changing color, and keyboard activation.

### Use player ink for the active-turn border

**Status:** Implemented and technically validated on December 4, 2026; visual acceptance by the
product owner remains pending.

**Audience and problem:** Both players share one screen from opposite sides, so the current panel
border helps them identify whose turn it is. Its neutral ink does not reinforce the color language
already used by claimed lines and boxes.

**Options compared:** Keeping the neutral border avoids a visual change but leaves the signals
disconnected. Tinting the complete panel would make the turn prominent but compete with the board and
could reduce contrast. The selected approach changes only the existing hand-drawn border to the active
player's ink color.

**Implemented behavior:** During an unfinished match, only the panel whose turn it is receives the
hand-drawn border in that player's selected color. A move that passes the turn moves the colored border
to the opponent, while capturing a box keeps it with the scoring player. Changing ink during a match
updates the border immediately when that player is active and uses the new color on their next turn
when they are waiting. Completed games have no active-turn border.

The existing **Your turn/Waiting** text remains, so color is not the only status indicator. The change
adds no animation, glow, persistence, translation, rule, or offline behavior.

**Validation completed:** Rendered-output regression coverage verifies that only the active panel uses
its player's exact ink color, the indicator follows the turn, the text status remains present, and
completed games do not expose an active border. The complete Node test suite, ESLint, Prettier check,
production build, and browser validation cover both board sizes, light and dark themes, portrait and
short-landscape layouts, and light and dark player inks.

### Make the most recent move easy to find

**Status:** Implemented and technically validated on December 4, 2026; validation with pairs of players
remains pending.

**Implemented behavior:** During an unfinished match, the game remembers the most recently drawn line.
The cue stays absent for the first five moves, when the previous move remains easy to identify. From
the sixth move onward, five seconds without a move causes the latest line to make a subtle 400 ms
pencil-like wobble. It repeats every five seconds until somebody plays. Only the curve's control point
moves by at most two pixels; its endpoints, color, layout, and interactive area remain fixed.

A new move replaces the remembered line and restarts the delay. Game Options, open color selectors,
hidden pages, route changes, restarts, and completed games cancel the cue. Returning to the visible
board starts a fresh five-second delay. Devices requesting reduced motion receive a static dashed
outline after the same delay instead of deformation. The cue has no sound, text, new control, or effect
on the rules.

The latest line is stored with active games. Legacy saved games infer it from their ordered edge data;
invalid or unavailable legacy data safely produces no cue.

**Validation completed:** Automated coverage verifies latest-move tracking, invalid-move safety,
restart cleanup, legacy hydration, the five-to-six-move threshold, a single marked line, and the
absence of the marker on completed games. The complete Node test suite, ESLint, Prettier check, and
production build pass. Browser validation in Firefox covered the five-second delay, 400 ms restoration,
Game Options pause and `Escape` resume, reduced motion, the final board, both board sizes, light and
dark themes, 360 × 740 portrait, 740 × 360 short landscape, and 1280 × 800 desktop layouts.

**Validation remaining:** Ask pairs to look away from a board with at least six moves, return, and
identify the latest move without explanation. Confirm that they find it more reliably, never mistake
the cue for an available edge, and do not find the five-second repetition distracting.

### Play against the computer

**Hypothesis:** A computer opponent would make the game usable when only one player is available.

**Scope questions:**

- Which board sizes and difficulty levels are necessary for a useful first version?
- Should the computer feel optimal, human-like, fast, or intentionally imperfect?
- Can all decision-making run offline without blocking the UI on low-powered phones?
- How should computer players appear in local statistics and rematches?
- Does the existing two-sided board layout still make sense for solo play?

**Possible staged approach:** Begin with a fast legal-move opponent to validate solo demand, then test a
heuristic opponent that captures boxes and avoids obvious sacrifices. Do not commit to minimax or
multiple difficulty levels until performance and player interest justify them.

**Validation:** First confirm demand with current users. Then measure turn latency, completion rate,
rematches, perceived fairness, and whether players can distinguish difficulty levels. Add deterministic
tests for computer decisions before shipping.

### “Global score” or leaderboard

**Current state:** The app already ranks registered players by wins, win rate, and captured boxes, but
all history is stored locally in the current browser. There is no account system or server.

**This idea is intentionally unresolved.** “Global” might mean:

- A combined scoreboard for everyone using one device.
- All-time statistics for one player across local matches.
- A shareable score card without central storage.
- A true online leaderboard across devices and players.

The first three can remain local or privacy-preserving. A true online leaderboard introduces backend
hosting, identity, moderation, duplicate names, cheating, child privacy, deletion requests, offline
synchronization, and operating costs.

**Validation:** Define the actual user need before choosing technology. Test whether players want local
rivalry, personal progress, or public competition. Do not build an online leaderboard until identity,
privacy, moderation, anti-abuse rules, ownership, and ongoing cost are explicitly accepted.

## Future promotion plan

### Positioning to test

Primary message:

> Turn your phone into a notebook page. Two players, one device, no account, nothing to install, and no ads.

Alternative messages:

- The notebook game, without using paper.
- Two players. One phone. A page that never runs out.
- Remember playing this at school?
- Dots & Boxes the way we used to play it.

Do not choose a final message by preference alone. Test which message produces completed games and
recommendations to another person.

### Promotion sequence

1. **Small private test:** Share with 15–30 families, teachers, friends, and their children. Ask them to
   finish one game and report what was clear, confusing, and memorable.
2. **Short demonstrations:** Create 10–15 second vertical clips showing two people drawing lines, a box
   being captured, the notebook details, and a direct play link.
3. **itch.io page:** Publish the HTML5 build as a mobile-friendly browser game with a strong cover,
   vertical screenshot, GIF, concise description, and clear controls. itch.io documents direct HTML5
   play, fullscreen launch, and mobile-friendly configuration in its
   [HTML5 upload guide](https://itch.io/docs/creators/html5).
4. **Relevant communities:** Share the design story and ask for specific feedback in communities for
   paper games, web games, progressive web apps, families, and teachers. Avoid link-only promotion.
5. **Product Hunt later:** Consider a launch only after there are real player comments, good visual
   assets, and a refined public page. Its official
   [launch guide](https://help.producthunt.com/en/collections/19793093-launch-guide) describes the
   required product information and launch preparation.
6. **Search discoverability:** Add accurate metadata and consider valid `WebApplication`/`VideoGame`
   structured data. Never fabricate ratings or reviews. See Google's
   [software application documentation](https://developers.google.com/search/docs/appearance/structured-data/software-app).

### Assets to prepare

- A stable, short public URL.
- One horizontal sharing image and one vertical mobile image.
- A short gameplay GIF or video.
- Spanish and English descriptions when both experiences are ready.
- A lightweight way to send feedback.
- A post-game sharing message that does not interrupt play.

### Initial validation targets

Use these as learning goals, not vanity metrics:

- At least 50 completed games from the first test group.
- Whether new players can begin without direct instruction.
- Game completion and rematch intent.
- Which message or clip leads to an actual game, not only a click.
- Qualitative feedback about the notebook feel and shared-device experience.
- Evidence that players voluntarily show or send the game to someone else.

Avoid paid advertising until the target audience, message, and repeat-play behavior are understood.

## Parking lot

Keep new ideas here until they have a stated user problem and validation plan. Do not let the parking
lot silently become a committed backlog.

## Engineering follow-up

### Technical risk review

Reviewed on 2026-12-17. Use this summary when planning future engineering work so resolved
repository-hygiene concerns are not reopened unnecessarily.

#### Priority 1: Expand focused end-to-end coverage

The deterministic Hex matrix now provides reproducible Chromium coverage with screenshots, traces,
and logs under `output/playwright/`. The main remaining quality risk is that Dots & Boxes,
Tic-Tac-Toe, Sprouts, and Hangman do not share a smaller automated browser baseline. Follow the
dedicated **Expand Playwright browser coverage** plan below and avoid duplicating game-model tests.

#### Priority 2: Make the Dots & Boxes starting player deterministic in tests

`src/game/Game.js` selects the initial player with `Math.random()` inside the constructor. Existing
tests compensate by overwriting `turn` and `first` after construction. Inject a random function with
`Math.random` as the production default, matching the pattern already used by Tic-Tac-Toe, and add
tests for both possible starting players.

#### Priority 3: Complete the Dots & Boxes module migration

`src/games/dots-and-boxes/index.js` is currently a compatibility facade over the implementation in
`src/game/`; there are not two competing implementations. Move the implementation into the game
namespace, temporarily make the old `src/game/` modules re-export from the new location, update
internal and test imports, and remove the compatibility path after it has no consumers.

#### Confirmed resolved: generated files and QA artifacts

- `dist/` is ignored and is not tracked. CI builds it and uploads it as the GitHub Pages artifact.
- `.playwright-cli/` and `output/playwright/` are ignored and are not tracked. They may be cleaned
  locally when no longer useful, but they are not a repository synchronization risk.

### Expand Playwright browser coverage

**Current state:** The project has Node-based unit tests, the Playwright CLI, and a deterministic Hex
browser matrix invoked with `npm run qa:hex`. The other four games still rely on unit/rendered-view
coverage plus focused manual browser verification.

Reuse the existing browser installation, fixed-port Vite lifecycle, artifact conventions, and
single-session approach. Add small game-specific flows behind one shared command, keeping browser
tests focused on critical journeys rather than duplicating the game-model unit tests.

The initial browser coverage should include:

- Starting and completing each game, including every supported board-size or setup variant.
- Refreshing and resuming an unfinished game.
- Opening Game Options and using it with touch-equivalent clicks and the keyboard.
- Cancelling a match restart without changing the board.
- Requiring confirmation from both players before restarting a match.
- Verifying that a restart preserves the applicable players, colors, variant, and starting role while
  clearing the active round state.
- Protecting Hangman's secret-word handoff and verifying proposer alternation on rematch.
- Rematches, settings persistence, hash-route deep links, light and dark themes, and narrow mobile and
  short landscape layouts.

Keep Chromium as the shared baseline unless a browser-specific defect justifies expansion. Cover one
desktop, one narrow mobile, and one short-landscape viewport across the suite without multiplying
every flow by every viewport. Document the shared local and CI commands alongside `npm run qa:hex`.
