import { TournamentFormat, type Hole, type ScoringEvent } from '@prisma/client';
import { allocateHandicapStrokes, netScore } from '@tourney/shared';

export type ProjectionTotals = {
  grossTotal: number;
  netTotal: number;
  holesPlayed: number;
  teamTotal: number;
};

export function computePlayerProjection(
  scoringEvents: ScoringEvent[],
  holes: Hole[],
  courseHandicap: number,
  format: TournamentFormat,
): ProjectionTotals {
  const scoreByHole = new Map<number, number>();
  for (const event of scoringEvents) {
    if (event.holeNumber && event.grossStrokes) {
      scoreByHole.set(event.holeNumber, event.grossStrokes);
    }
  }

  const allocations = allocateHandicapStrokes(
    courseHandicap,
    holes.map((h) => ({ holeNumber: h.number, strokeIndex: h.strokeIndex })),
  );

  let grossTotal = 0;
  let netTotal = 0;
  let holesPlayed = 0;

  for (const [holeNumber, gross] of scoreByHole.entries()) {
    const alloc = allocations.find((a) => a.holeNumber === holeNumber);
    const strokesReceived = alloc?.strokesReceived ?? 0;
    grossTotal += gross;
    netTotal += netScore(gross, strokesReceived);
    holesPlayed += 1;
  }

  const teamTotal = format === 'STROKE_PLAY' ? 0 : grossTotal;

  return { grossTotal, netTotal, holesPlayed, teamTotal };
}

export function computeTeamTotal(
  format: TournamentFormat,
  teamEventsByPlayer: Map<string, ScoringEvent[]>,
  holes: Hole[],
  handicaps: Map<string, number>,
): number {
  if (format === 'STROKE_PLAY') return 0;

  const holeNumbers = holes.map((h) => h.number);
  const byPlayerHoleGross = new Map<string, Map<number, number>>();
  const byPlayerHoleNet = new Map<string, Map<number, number>>();

  for (const [playerId, events] of teamEventsByPlayer.entries()) {
    const grossMap = new Map<number, number>();
    const netMap = new Map<number, number>();
    const handicap = handicaps.get(playerId) ?? 0;
    const allocations = allocateHandicapStrokes(
      handicap,
      holes.map((h) => ({ holeNumber: h.number, strokeIndex: h.strokeIndex })),
    );

    for (const event of events) {
      if (!event.holeNumber || !event.grossStrokes) continue;
      grossMap.set(event.holeNumber, event.grossStrokes);
      const strokes = allocations.find((a) => a.holeNumber === event.holeNumber)?.strokesReceived ?? 0;
      netMap.set(event.holeNumber, netScore(event.grossStrokes, strokes));
    }

    byPlayerHoleGross.set(playerId, grossMap);
    byPlayerHoleNet.set(playerId, netMap);
  }

  let teamTotal = 0;

  for (const hole of holeNumbers) {
    const grossCandidates = [...byPlayerHoleGross.values()].map((m) => m.get(hole)).filter((v): v is number => v !== undefined);
    const netCandidates = [...byPlayerHoleNet.values()].map((m) => m.get(hole)).filter((v): v is number => v !== undefined);

    if (format === 'SCRAMBLE' && grossCandidates.length > 0) {
      teamTotal += Math.min(...grossCandidates);
    }
    if (format === 'BEST_BALL' && netCandidates.length > 0) {
      teamTotal += Math.min(...netCandidates);
    }
  }

  return teamTotal;
}
