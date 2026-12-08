import SproutsGame, { hydrateGeometry, sproutsSpotCounts } from './geometry.js';

export {
  SPROUTS_BOARD,
  createInitialSpots,
  distance,
  pathData,
  sproutsSpotCounts,
} from './geometry.js';

export function hydrateSproutsGame(value) {
  if (!value || !sproutsSpotCounts.includes(value.spotCount)) return null;
  return hydrateGeometry(value, new SproutsGame(value.spotCount, value.players));
}

export default SproutsGame;
