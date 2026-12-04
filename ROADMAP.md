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

## Suggested next-session priorities

### 1. Internationalization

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

### 2. Improve “How to Play”

**Current state:** The guide is a single paragraph explaining turns, boxes, extra turns, and the win
condition.

**Hypothesis:** A short visual walkthrough will teach the extra-turn rule and box capture more clearly
than a longer text explanation.

**Analyze before implementation:**

- Identify the rules new players most often misunderstand.
- Compare a static illustrated guide, a step-by-step interactive example, and a first-game tutorial.
- Decide whether the guide should explain strategy or only rules.
- Ensure examples work in every language without relying on color alone.
- Keep an obvious skip/back path and full keyboard/screen-reader support.

**Validation:** Ask several first-time players to explain the rules after using the current guide, then
repeat with a low-fidelity proposed guide. Success means they can start a game, recognize a completed
box, and understand why the scoring player moves again without outside explanation.

### 3. Improve the end-of-game experience

**Status:** Implemented on December 3, 2026; visual acceptance remains pending.

**Implemented behavior:** After the final capture message, the completed board remains visible on the
result route with both player panels and final scores in their shared-device orientations. A modal
result card announces the winner or draw and provides **View final board**, **Rematch**, and **Main
menu**. Viewing the board collapses the card into a compact result summary with **Show result** so the
post-match actions remain available.

The completed board is read-only, including when restored after refresh. The result dialog initially
focuses **View final board**; pressing `Escape` also reveals the board and moves focus to the compact
result control. Reopening the result restores focus to the primary action. The short result animation
respects the existing reduced-motion rule.

**Validation completed:** Rendered output has regression coverage for the preserved final board,
escaped player names, result actions, and the absence of active edge and game-option controls. The
complete Node test suite, ESLint, Prettier check, and production build pass.

**Validation remaining:** Inspect both board sizes in light and dark themes at narrow portrait and
short landscape dimensions. Confirm that both players can identify the winner and score, inspect the
board, reopen the result, and start a rematch without instruction. Automated browser coverage remains
part of the **Add Playwright end-to-end testing** follow-up.

## Further product ideas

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
engineering follow-up under **Add Playwright end-to-end testing**.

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

> Turn your phone into a notebook page. Two players, one device, no account, and nothing to install and no adds.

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

### Add Playwright end-to-end testing

**Current state:** The project has Node-based unit tests, but it does not include Playwright or an
automated browser test configuration. Visible interaction changes therefore still require manual
browser verification.

Add Playwright only as an explicit testing-infrastructure change, including its browser installation,
local Vite server lifecycle, artifact location, and CI behavior. Keep end-to-end tests focused on
critical user journeys rather than duplicating the game-model unit tests.

The initial browser coverage should include:

- Starting and completing games with both board sizes.
- Refreshing and resuming an unfinished game.
- Opening Game Options and using it with touch-equivalent clicks and the keyboard.
- Cancelling a match restart without changing the board.
- Requiring confirmation from both players before restarting a match.
- Verifying that a restart preserves players, colors, board size, and starting player while clearing
  lines, boxes, scores, and streak state.
- Rematches, settings persistence, hash-route deep links, light and dark themes, and narrow mobile and
  short landscape layouts.

Before implementation, decide which browser projects and viewport matrix provide useful coverage
without making the small application unnecessarily expensive to maintain. Document the local and CI
commands alongside the existing test commands in the repository guidelines.
