export const pitch = Object.freeze({ width: 8, height: 10, goalWidth: 2, goalDepth: 1 });

const { width, height, goalWidth, goalDepth } = pitch;
const centerX = width / 2;

export const kickoff = Object.freeze([centerX, height / 2]);
export const goalLeft = centerX - goalWidth / 2;
export const goalRight = centerX + goalWidth / 2;
export const topGoal = -goalDepth;
export const bottomGoal = height + goalDepth;

// Walk the perimeter, leaving both mouths open.
export const outline = [
  [0, 0],
  [goalLeft, 0],
  [goalLeft, topGoal],
  [goalRight, topGoal],
  [goalRight, 0],
  [width, 0],
  [width, height],
  [goalRight, height],
  [goalRight, bottomGoal],
  [goalLeft, bottomGoal],
  [goalLeft, height],
  [0, height],
  [0, 0],
];
