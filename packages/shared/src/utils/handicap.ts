export type HoleStrokeAllocation = {
  holeNumber: number;
  strokeIndex: number;
  strokesReceived: number;
};

export function allocateHandicapStrokes(
  courseHandicap: number,
  holes: Array<{ holeNumber: number; strokeIndex: number }>,
): HoleStrokeAllocation[] {
  const sorted = [...holes].sort((a, b) => a.strokeIndex - b.strokeIndex);
  const base = Math.floor(courseHandicap / 18);
  const remainder = courseHandicap % 18;

  return sorted.map((hole, index) => ({
    holeNumber: hole.holeNumber,
    strokeIndex: hole.strokeIndex,
    strokesReceived: base + (index < remainder ? 1 : 0),
  }));
}

export function netScore(gross: number, strokesReceived: number): number {
  return Math.max(1, gross - strokesReceived);
}
