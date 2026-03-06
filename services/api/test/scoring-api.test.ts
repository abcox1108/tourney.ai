import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/index.js';

vi.mock('../src/lib/db.js', () => {
  const memory: Record<string, any> = {
    scoringEvents: new Map(),
  };

  return {
    prisma: {
      group: {
        findUnique: vi.fn(async ({ where }: any) => ({ id: where.id, roundId: 'round-1' })),
      },
      scoringEvent: {
        findUnique: vi.fn(async ({ where }: any) => memory.scoringEvents.get(where.id)),
        create: vi.fn(async ({ data }: any) => {
          memory.scoringEvents.set(data.id, data);
          return data;
        }),
        findMany: vi.fn(async () => []),
      },
      round: {
        findUnique: vi.fn(async ({ where }: any) =>
          where.id === 'round-1' ? { id: 'round-1', courseId: 'course-1', finalizedAt: null } : null,
        ),
      },
      event: {
        findUnique: vi.fn(async () => ({ id: 'event-1', format: 'STROKE_PLAY' })),
      },
      eventPlayer: {
        findUnique: vi.fn(async () => ({ id: 'player-1', handicapIndex: 8, groupId: 'group-1' })),
      },
      hole: {
        findMany: vi.fn(async () => []),
      },
      leaderboardProjection: {
        upsert: vi.fn(async () => ({})),
        findMany: vi.fn(async () => []),
      },
    },
  };
});

describe('scoring API', () => {
  it('enforces idempotency on duplicate event ids', async () => {
    const app = buildApp();

    const payload = {
      id: 'evt-00112233',
      eventId: 'event-1',
      roundId: 'round-1',
      groupId: 'group-1',
      playerId: 'player-1',
      holeNumber: 1,
      grossStrokes: 4,
      createdById: 'user-1',
      source: 'mobile',
    };

    const first = await app.inject({ method: 'POST', url: '/api/scoring/events', payload });
    const second = await app.inject({ method: 'POST', url: '/api/scoring/events', payload });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(200);
    expect(second.json().status).toBe('duplicate');
  });

  it('rejects mismatched group/round', async () => {
    const app = buildApp();

    const payload = {
      id: 'evt-99112233',
      eventId: 'event-1',
      roundId: 'round-2',
      groupId: 'group-1',
      playerId: 'player-1',
      holeNumber: 1,
      grossStrokes: 4,
      createdById: 'user-1',
      source: 'mobile',
    };

    const resp = await app.inject({ method: 'POST', url: '/api/scoring/events', payload });
    expect(resp.statusCode).toBe(400);
  });
});
