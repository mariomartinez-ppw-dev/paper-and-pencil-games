# Plan: prevent premature Sprouts game endings

## Summary

Sprouts currently uses the same heuristic path generator both to draw tap-to-tap curves and to
decide whether any legal move remains. A generated path can fail even when a player could draw a
valid freehand path, causing `hasLegalMove()` to return `false` and award the game prematurely.

The fix should preserve the current compact, organic paths as the preferred behavior while adding
an endpoint-aware fallback search. The game must only end after the fallback also proves that no
playable connection exists.

## Confirmed failure mode

- `candidatePaths()` samples a finite collection of arcs, waypoint detours, and perimeter detours.
- `findPath()` returns `null` when all sampled paths fail `validatePath()`.
- `hasLegalMove()` treats that `null` result as proof that no legal connection exists.
- A reproduced loop-and-bridge position rejected all 21 generated candidates for each available
  pair, while `validatePath()` accepted a manually constructed exterior route.
- The missing route needed short endpoint escape segments before following the board perimeter and
  approaching the destination through its free sector.

## Implementation plan

1. Separate preferred path generation from legal-path discovery.
   - Keep the existing candidates as the first, visually preferred pass.
   - Add a fallback planner that searches only after the preferred candidates fail.
   - Use the same combined planner for tap-to-tap play and end-of-game detection.

2. Make the fallback endpoint-aware.
   - Inspect the incident curve directions at each available spot.
   - Sample short departure and arrival segments in collision-free angular sectors.
   - Connect compatible escape points through free-space waypoints, including the four board edges
     and corners.
   - Reconstruct and simplify candidate polylines, then accept only paths that pass the existing
     `validatePath()` checks.
   - Do not solve the defect by adding one hardcoded route for the reported board.

3. Prevent uncertain searches from declaring a winner.
   - Represent legal-move discovery as `found`, `none`, or `indeterminate` rather than relying on a
     nullable aesthetic path.
   - Set `done` and `winner` only for a conclusive `none` result.
   - Keep the game active when a bounded fallback search cannot reach a conclusion.

4. Keep persistence and rendering compatible.
   - Do not change the serialized Sprouts game shape unless the planner requires durable metadata.
   - Preserve freehand validation, restart, hydration, player turns, and the existing result dialog.
   - Keep pathfinding deterministic for the same saved position.

## Tests and acceptance criteria

- Add a regression fixture matching the loop-and-bridge topology from the reported game.
- Demonstrate that the preferred candidates fail but the fallback finds a valid exterior path.
- Verify that the preceding move does not set `done` and does not assign `winner`.
- Verify that tapping the two remaining spots produces the fallback curve successfully.
- Retain genuine no-move coverage, including separated faces and exhausted spot capacity.
- Cover endpoint escape sectors in several rotations and near each board edge.
- Confirm that generated fallback paths remain within bounds, avoid spots and curves, leave room for
  the new spot, and are deterministic.
- Run `npm test`, `npm run lint`, `npm run format:check`, `npm run build`, and focused browser QA for
  both 2-spot and 3-spot Sprouts games.

The work is complete when the reproduced board remains playable, truly blocked boards still end
automatically, and move detection agrees with the path that tap-to-tap interaction can actually
draw.

## Reusable implementation prompt

```text
Investigate and fix premature game endings in the Sprouts implementation of this repository.

Read AGENTS.md and SPROUTS_LEGAL_MOVE_PLAN.md completely before making changes. The confirmed root
cause is that hasLegalMove() treats failure of the finite candidatePaths()/findPath() heuristic as
proof that no legal move exists. A reproduced loop-and-bridge position rejects every generated
candidate even though validatePath() accepts an exterior path that leaves and enters the remaining
spots through their free angular sectors.

Implement the plan in SPROUTS_LEGAL_MOVE_PLAN.md. Preserve the current organic paths as the preferred
first pass, then add an endpoint-aware fallback legal-path search. Use the same combined planner for
tap-to-tap moves and game-over detection. Do not patch only the reported coordinates or add a single
hardcoded detour. Do not declare a winner when the search result is indeterminate.

Add a regression fixture for the reported topology plus genuine no-move and rotated endpoint-sector
cases. Keep saved games compatible and pathfinding deterministic. Verify with npm test, npm run lint,
npm run format:check, npm run build, and focused browser QA for 2-spot and 3-spot Sprouts. Explain the
algorithm, tradeoffs, files changed, and verification results in the final response.
```
