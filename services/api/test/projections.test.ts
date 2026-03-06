import { describe, expect, it } from 'vitest';
import { allocateHandicapStrokes } from '@tourney/shared';
import { computePlayerProjection } from '../src/lib/projections.js';

describe('handicap stroke allocation', () => {
  it('allocates one stroke to hardest holes for handicap remainder', () => {
    const holes = Array.from({ length: 18 }, (_, idx) => ({ holeNumber: idx + 1, strokeIndex: idx + 1 }));
    const allocation = allocateHandicapStrokes(20, holes);
    const receivingExtra = allocation.filter((h) => h.strokesReceived === 2);

    expect(receivingExtra).toHaveLength(2);
    expect(receivingExtra.map((h) => h.strokeIndex)).toEqual([1, 2]);
  });
});

describe('projection totals', () => {
  it('computes gross and net totals from score events', () => {
    const holes = [
      { id: 'h1', courseId: 'c1', number: 1, par: 4, strokeIndex: 1, yards: 350 },
      { id: 'h2', courseId: 'c1', number: 2, par: 4, strokeIndex: 2, yards: 360 },
    ] as any;

    const events = [
      {
        id: 'e1',
        eventId: 'ev1',
        roundId: 'r1',
        groupId: 'g1',
        playerId: 'p1',
        holeNumber: 1,
        eventType: 'SCORE_ENTERED',
        grossStrokes: 5,
      },
      {
        id: 'e2',
        eventId: 'ev1',
        roundId: 'r1',
        groupId: 'g1',
        playerId: 'p1',
        holeNumber: 2,
        eventType: 'SCORE_ENTERED',
        grossStrokes: 4,
      },
    ] as any;

    const totals = computePlayerProjection(events, holes, 2, 'STROKE_PLAY');

    expect(totals.grossTotal).toBe(9);
    expect(totals.netTotal).toBe(7);
    expect(totals.holesPlayed).toBe(2);
  });
});
