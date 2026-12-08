export const sproutsSpotCounts = [2, 3];

const spotZones = {
  2: [
    { x: 300, y: 350, jitterX: 55, jitterY: 90 },
    { x: 700, y: 350, jitterX: 55, jitterY: 90 },
  ],
  3: [
    { x: 500, y: 205, jitterX: 70, jitterY: 45 },
    { x: 315, y: 495, jitterX: 60, jitterY: 45 },
    { x: 685, y: 495, jitterX: 60, jitterY: 45 },
  ],
};

function randomOffset(random, amount) {
  return (Math.min(1, Math.max(0, Number(random()) || 0)) * 2 - 1) * amount;
}

export function createInitialSpots(count, random = Math.random) {
  if (!sproutsSpotCounts.includes(count)) throw new RangeError('Unsupported Sprouts spot count');
  return spotZones[count].map((zone, index) => ({
    id: index,
    x: Math.round(zone.x + randomOffset(random, zone.jitterX)),
    y: Math.round(zone.y + randomOffset(random, zone.jitterY)),
    degree: 0,
  }));
}

export default class SproutsGame {
  constructor(spotCount, players, random = Math.random) {
    if (!sproutsSpotCounts.includes(spotCount)) {
      throw new RangeError('Unsupported Sprouts spot count');
    }
    this.spotCount = spotCount;
    this.players = players;
    this.date = new Date().toISOString();
    this.first = random() < 0.5 ? 0 : 1;
    this.turn = this.first;
    this.spots = createInitialSpots(spotCount, random);
    this.curves = [];
    this.done = false;
  }
}

export function hydrateSproutsGame(value) {
  if (
    !value ||
    !sproutsSpotCounts.includes(value.spotCount) ||
    !Array.isArray(value.players) ||
    !Array.isArray(value.spots) ||
    value.spots.length !== value.spotCount
  ) {
    return null;
  }
  const validSpots = value.spots.every(
    (spot) =>
      Number.isFinite(spot.x) &&
      Number.isFinite(spot.y) &&
      spot.x >= 150 &&
      spot.x <= 850 &&
      spot.y >= 140 &&
      spot.y <= 560,
  );
  if (!validSpots) return null;
  const game = Object.assign(new SproutsGame(value.spotCount, value.players), value);
  game.spots = value.spots.map((spot) => ({ ...spot }));
  game.curves = Array.isArray(value.curves) ? value.curves.map((curve) => ({ ...curve })) : [];
  return game;
}
