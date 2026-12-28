import { columns, neighbors, pointCount, starts } from './board.js';
import {
  defaultDifficulty,
  fitsDifficulty,
  measureBoard,
  profiles,
  validDifficulty,
} from './difficulty.js';

export const generationAttempts = 24;

const protectedPoints = new Set(starts.flatMap((point) => [point, ...neighbors(point, [])]));
const allPoints = Array.from({ length: pointCount }, (_, point) => point);
const fallbackBoards = {
  easy: [9, 11, 13, 16, 36, 69, 73, 76, 89, 92],
  medium: [3, 4, 38, 43, 44, 45, 46, 47, 62, 72, 73, 74, 75, 76, 81, 92, 94, 102],
  hard: [
    2, 16, 17, 18, 20, 21, 22, 23, 24, 30, 35, 48, 50, 51, 52, 56, 58, 59, 60, 61, 62, 63, 72, 73,
    74, 75, 77, 78, 79, 85, 89,
  ],
};

function randomBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function addBarrier(bushes, crossings, row, firstGap, gapWidth) {
  for (let column = 0; column < columns; column++) {
    const point = row * columns + column;
    if (column < firstGap || column >= firstGap + gapWidth) {
      bushes.push(point);
    } else {
      crossings.add(point);
      crossings.add(point - columns);
      crossings.add(point + columns);
    }
  }
}

function candidate(difficulty, random) {
  const bushes = [];
  const crossings = new Set();
  if (difficulty === 'medium') {
    addBarrier(bushes, crossings, randomBetween(random, 3, 5), randomBetween(random, 0, 1), 3);
    addBarrier(bushes, crossings, randomBetween(random, 8, 10), randomBetween(random, 4, 5), 3);
  }
  if (difficulty === 'hard') {
    addBarrier(bushes, crossings, randomBetween(random, 2, 3), randomBetween(random, 3, 5), 1);
    addBarrier(bushes, crossings, randomBetween(random, 5, 7), randomBetween(random, 1, 2), 1);
    addBarrier(bushes, crossings, randomBetween(random, 9, 10), randomBetween(random, 4, 6), 1);
  }

  const pool = allPoints.filter(
    (point) => !protectedPoints.has(point) && !crossings.has(point) && !bushes.includes(point),
  );
  let scattered = 0;
  while (scattered < profiles[difficulty].scattered && pool.length) {
    const [point] = pool.splice(randomBetween(random, 0, pool.length - 1), 1);
    if (
      difficulty === 'easy' &&
      neighbors(point, []).some((neighbor) => bushes.includes(neighbor))
    ) {
      continue;
    }
    bushes.push(point);
    scattered++;
  }
  return bushes;
}

export function generateBoard(difficulty = defaultDifficulty, random = Math.random) {
  const level = validDifficulty(difficulty) ? difficulty : defaultDifficulty;
  for (let attempt = 0; attempt < generationAttempts; attempt++) {
    const bushes = candidate(level, random);
    if (fitsDifficulty(measureBoard(bushes), level)) {
      const rotate = random() < 0.5;
      return bushes.map((point) => (rotate ? pointCount - 1 - point : point)).sort((a, b) => a - b);
    }
  }
  return [...fallbackBoards[level]];
}
