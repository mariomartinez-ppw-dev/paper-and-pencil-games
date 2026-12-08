const POINTER_RADII = {
  mouse: { acquire: 32, release: 44 },
  pen: { acquire: 36, release: 48 },
  touch: { acquire: 40, release: 52 },
};

export function snapDistanceForCanvas(width, pointerType = 'mouse', releasing = false) {
  const radii = POINTER_RADII[pointerType] ?? POINTER_RADII.mouse;
  const pixels = releasing ? radii.release : radii.acquire;
  return width > 0 ? (pixels / width) * 1000 : 0;
}

export function nearestAvailableSpot(
  spots,
  point,
  acquireDistance,
  currentId = null,
  releaseDistance = acquireDistance,
) {
  if (!point || !Array.isArray(spots)) return null;
  const current = currentId === null ? null : spots.find((spot) => spot.id === currentId);
  if (
    current?.degree < 3 &&
    Math.hypot(current.x - point.x, current.y - point.y) <= releaseDistance
  ) {
    return current;
  }
  return spots
    .filter((spot) => spot.degree < 3)
    .map((spot) => ({ spot, distance: Math.hypot(spot.x - point.x, spot.y - point.y) }))
    .filter(({ distance }) => distance <= acquireDistance)
    .sort((first, second) => first.distance - second.distance)[0]?.spot;
}
