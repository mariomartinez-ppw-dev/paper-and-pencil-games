# Design Direction

This document governs every game in the catalog, current or new. If a game and this direction disagree, the game changes. The only ways out are the exceptions in section 9.

## 1. The Idea

**A school notebook you can play.** Two people, a ruled sheet, and a pencil. Each game is another page of the same notebook, drawn by the same hand.

When in doubt, ask in this order:

1. Could it be done with pencil on paper? If not, it stays out.
2. Is it needed to play this turn? If not, it leaves the match screen.
3. Does it already exist in another game? If so, use it as is.

## 2. Catalog Limits

**A game belongs** if it:

- is really played with pencil and paper, or can be drawn that way without losing its rules;
- is turn-based;
- can be explained in 4 steps or fewer;
- fits entirely on one portrait screen, with no scrolling or zooming;
- uses a single main gesture: tap, draw, or type.

An on-screen die is allowed.

**A game does not belong** if it:

- depends on reflexes or real time;
- needs cards, physical dice, photos, or realistic illustrations;
- can only be understood through long text;
- requires its own style, menu, or navigation.

## 3. Line

| Level  | Weight | Use                                         |
| ------ | ------ | ------------------------------------------- |
| Fine   | 1 px   | Dotted guides, dividers, background grids   |
| Normal | 2 px   | Buttons, cards, keys, icons, cells          |
| Board  | 3 px   | Board lines, frame around the active player |
| Move   | 4 px   | Whatever a player draws                     |

- There are no other weights. Board dots are 8 px wide.
- Outlines are irregular; position and alignment are exact.
- Available lines are dotted. Played lines are solid.
- Fills are flat or hatched by hand.

**Not allowed:** gradients, glows, colored shadows, 3D, textures other than paper, and emoji.

## 4. Color

These are the light theme values. The dark theme keeps the same roles with its own values.

| Color      | Value                 | Use                              |
| ---------- | --------------------- | -------------------------------- |
| Ink        | `#272c38`             | Text, board, buttons, icons      |
| Slate blue | `#536c86`             | Secondary text and statuses      |
| Rust       | `#a94d22`             | Match in progress                |
| Pale pink  | `#f5ece7`             | Primary action, one per screen   |
| Red        | same as Restart match | Only actions that erase progress |

- The screen is ink on paper. Strong color belongs to the players.
- A player's color appears on their dot, the frame of their turn, and their moves. Never on text.
- A game does not add colors of its own.
- Minimum contrast of a player color against the background: 3:1, in both themes.
- Color is never the only way to tell players apart.

## 5. Motion

**No animation lasts longer than 4.6 seconds.** That is a ceiling, not a target.

| Animation                 | Maximum duration |
| ------------------------- | ---------------- |
| Game icon, one full cycle | 4.6 s            |
| Victory celebration       | 1.5 s            |
| Drawing a move            | 0.3 s            |
| Turn or screen change     | 0.2 s            |

- An animation tells a single action: a line is drawn, a box closes, a piece drops.
- The icon shows the essential move of its game, using the game's own strokes.
- Motion looks drawn: lines are traced and marks appear.
- Only one thing animates at a time. During a match, the background and icons stay still.
- Players never have to wait for an animation to finish before they can tap.
- If the device asks for reduced motion, show the final drawing directly.

**Not allowed:** bounces, spins, particles, confetti, flashing, shaking, and zooming.

## 6. Match Screen

From top to bottom: opponent's panel, board, own panel, pause.

- The board is the largest and most visible element.
- The panel shows a color dot, name, and turn, plus **one game-specific detail at most**.
- That detail says how _this_ match is going or is needed for _this_ move.
- Wins, draws, records, and history never appear during a match.
- Only the active player has a frame.
- With text enlarged to 200%, nothing is cut off or forces sideways scrolling.
- If everything is in plain view, players sit face to face and the opponent's panel is rotated 180°.
- If there is secret information, the screen is hidden before the device changes hands.

## 7. Shared Screens

These are the same in every game: catalog card, menu, pause, result, Game options, Players & scores, and How to play. A game only changes their copy, drawings, and data.

A game may add at most **two screens of its own**, always before the match (choosing a size, preparing a fleet).

- The exit is at the bottom, at full width.
- Background doodles appear only in the catalog and menus, without touching text or buttons.
- The result shows 2 details at most.

## 8. Voice and Sound

- Short sentences, with a verb and no jargon: "Close boxes to claim them".
- One word per concept across the whole catalog. A tie is always a _draw_.
- A single handwritten typeface.
- Sounds come from a classroom: pencil, paper, eraser. No music or electronic effects.
- Everything makes sense with the sound off.

## 9. Exceptions

An exception is accepted only if **a rule of the game cannot be met without it**. Looking better is not a reason. Record it here before building it.

| Game        | Exception                           | Rule that requires it                    |
| ----------- | ----------------------------------- | ---------------------------------------- |
| Hex         | Board edges in player colors        | Each player connects two different sides |
| Sprouts     | Number above each dot               | Each dot allows three lines              |
| Hangman     | Keyboard and no panels              | One person writes and the other guesses  |
| Sea Battle  | Passing the device, and coordinates | The fleets are secret                    |
| Rabbit Race | Orange carrot                       | Marks the goal each player must reach    |

## 10. Before Accepting a Game

- [ ] Meets every "belongs" point and none of the "does not belong" points
- [ ] Uses only the line weights and colors in this document
- [ ] No animation exceeds its limit
- [ ] The panel has one game-specific detail at most
- [ ] Reuses the shared screens
- [ ] Players can be told apart without relying on color
- [ ] Every touch target is at least 44 px
- [ ] Can be played with a keyboard
- [ ] Looks right in light and dark themes, and with text at 200%
- [ ] Its exceptions are listed in section 9
- [ ] Next to another game in the catalog, it looks drawn by the same hand
