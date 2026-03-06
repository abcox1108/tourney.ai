import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { ScoringEventType } from '@prisma/client';
import { scoreEventInputSchema, syncBatchSchema } from '@tourney/shared';
import { prisma } from '../lib/db.js';
import { computePlayerProjection, computeTeamTotal } from '../lib/projections.js';
import { publishLeaderboard } from '../realtime/hub.js';

async function recalculateProjection(eventId: string, roundId: string, playerId: string): Promise<void> {
  const round = await prisma.round.findUnique({ where: { id: roundId } });
  if (!round) return;

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  const player = await prisma.eventPlayer.findUnique({
    where: { id: playerId },
    include: { group: true },
  });
  if (!event || !player) return;

  const holes = await prisma.hole.findMany({ where: { courseId: round.courseId }, orderBy: { number: 'asc' } });
  const scoringEvents = await prisma.scoringEvent.findMany({
    where: { eventId, roundId, playerId, eventType: { in: [ScoringEventType.SCORE_ENTERED, ScoringEventType.SCORE_EDITED] } },
    orderBy: { createdAt: 'asc' },
  });

  const projection = computePlayerProjection(scoringEvents, holes, Math.round(player.handicapIndex), event.format);
  let teamTotal = projection.teamTotal;

  if (event.format !== 'STROKE_PLAY' && player.teamName) {
    const teammates = await prisma.eventPlayer.findMany({
      where: { eventId, teamName: player.teamName },
    });

    const teamEventsByPlayer = new Map<string, Awaited<ReturnType<typeof prisma.scoringEvent.findMany>>>();
    const handicaps = new Map<string, number>();

    for (const teammate of teammates) {
      const teammateEvents = await prisma.scoringEvent.findMany({
        where: {
          eventId,
          roundId,
          playerId: teammate.id,
          eventType: { in: [ScoringEventType.SCORE_ENTERED, ScoringEventType.SCORE_EDITED] },
        },
      });
      teamEventsByPlayer.set(teammate.id, teammateEvents);
      handicaps.set(teammate.id, Math.round(teammate.handicapIndex));
    }

    teamTotal = computeTeamTotal(event.format, teamEventsByPlayer, holes, handicaps);
  }

  await prisma.leaderboardProjection.upsert({
    where: {
      eventId_playerId_roundId: {
        eventId,
        playerId,
        roundId,
      },
    },
    update: { ...projection, teamTotal },
    create: {
      eventId,
      roundId,
      playerId,
      ...projection,
      teamTotal,
    },
  });
}

export async function scoringRoutes(app: FastifyInstance) {
  app.post('/scoring/events', async (request, reply) => {
    const input = scoreEventInputSchema.parse(request.body);

    const group = await prisma.group.findUnique({ where: { id: input.groupId } });
    if (!group || group.roundId !== input.roundId) {
      return reply.code(400).send({ error: 'Invalid group/round combination' });
    }
    const round = await prisma.round.findUnique({ where: { id: input.roundId } });
    if (!round) return reply.code(404).send({ error: 'Round not found' });
    if (round.finalizedAt) return reply.code(409).send({ error: 'Round is finalized' });

    const player = await prisma.eventPlayer.findUnique({ where: { id: input.playerId } });
    if (!player || player.groupId !== input.groupId) {
      return reply.code(400).send({ error: 'Player is not in this group' });
    }

    const existing = await prisma.scoringEvent.findUnique({ where: { id: input.id } });
    if (existing) {
      return reply.code(200).send({ status: 'duplicate', event: existing });
    }

    const created = await prisma.scoringEvent.create({
      data: {
        id: input.id,
        eventId: input.eventId,
        roundId: input.roundId,
        groupId: input.groupId,
        playerId: input.playerId,
        holeNumber: input.holeNumber,
        eventType: ScoringEventType.SCORE_ENTERED,
        grossStrokes: input.grossStrokes,
        payload: input,
        createdById: input.createdById,
      },
    });

    await recalculateProjection(input.eventId, input.roundId, input.playerId);

    const leaderboard = await prisma.leaderboardProjection.findMany({
      where: { eventId: input.eventId, roundId: input.roundId },
      orderBy: [{ netTotal: 'asc' }, { grossTotal: 'asc' }],
    });

    publishLeaderboard(input.eventId, { type: 'leaderboard.updated', eventId: input.eventId, leaderboard });

    return reply.code(201).send({ status: 'accepted', event: created });
  });

  app.post('/scoring/sync', async (request) => {
    const input = syncBatchSchema.parse(request.body);
    const results = [] as Array<{ id: string; status: 'accepted' | 'duplicate' }>;

    for (const event of input.events) {
      const existing = await prisma.scoringEvent.findUnique({ where: { id: event.id } });
      if (existing) {
        results.push({ id: event.id, status: 'duplicate' });
        continue;
      }

      await prisma.scoringEvent.create({
        data: {
          id: event.id,
          eventId: event.eventId,
          roundId: event.roundId,
          groupId: event.groupId,
          playerId: event.playerId,
          holeNumber: event.holeNumber,
          eventType: ScoringEventType.SCORE_ENTERED,
          grossStrokes: event.grossStrokes,
          payload: event,
          createdById: event.createdById,
        },
      });

      await recalculateProjection(event.eventId, event.roundId, event.playerId);
      results.push({ id: event.id, status: 'accepted' });
    }

    return { results };
  });

  app.post('/scoring/attestation', async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, string>;
    if (!body.eventId || !body.roundId || !body.groupId || !body.playerId || !body.createdById) {
      return reply.code(400).send({ error: 'Missing attestation input' });
    }

    const attestation = await prisma.scoringEvent.create({
      data: {
        id: crypto.randomUUID(),
        eventId: body.eventId,
        roundId: body.roundId,
        groupId: body.groupId,
        playerId: body.playerId,
        eventType: ScoringEventType.ATTESTATION_SUBMITTED,
        payload: body,
        createdById: body.createdById,
        attestedById: body.createdById,
      },
    });

    return reply.code(201).send(attestation);
  });

  app.post('/scoring/edit', async (request, reply) => {
    const input = scoreEventInputSchema.parse(request.body);

    const created = await prisma.scoringEvent.create({
      data: {
        id: input.id,
        eventId: input.eventId,
        roundId: input.roundId,
        groupId: input.groupId,
        playerId: input.playerId,
        holeNumber: input.holeNumber,
        eventType: ScoringEventType.SCORE_EDITED,
        grossStrokes: input.grossStrokes,
        payload: input,
        createdById: input.createdById,
      },
    });

    await recalculateProjection(input.eventId, input.roundId, input.playerId);
    return reply.code(201).send({ status: 'edited', event: created });
  });

  app.post('/rounds/:roundId/finalize', async (request, reply) => {
    const params = (request.params ?? {}) as { roundId?: string };
    const body = (request.body ?? {}) as { eventId?: string; createdById?: string };
    if (!params.roundId || !body.eventId || !body.createdById) {
      return reply.code(400).send({ error: 'Missing finalize input' });
    }

    const round = await prisma.round.update({
      where: { id: params.roundId },
      data: { finalizedAt: new Date() },
    });
    const anyGroup = await prisma.group.findFirst({ where: { roundId: params.roundId } });
    const anyPlayer = anyGroup ? await prisma.eventPlayer.findFirst({ where: { groupId: anyGroup.id } }) : null;
    if (!anyGroup || !anyPlayer) {
      return reply.code(400).send({ error: 'Cannot finalize round without at least one group/player' });
    }

    await prisma.scoringEvent.create({
      data: {
        id: crypto.randomUUID(),
        eventId: body.eventId,
        roundId: params.roundId,
        groupId: anyGroup.id,
        playerId: anyPlayer.id,
        eventType: ScoringEventType.ROUND_FINALIZED,
        payload: { roundId: params.roundId, finalizedAt: round.finalizedAt?.toISOString() },
        createdById: body.createdById,
      },
    });

    return { roundId: round.id, finalizedAt: round.finalizedAt };
  });
}
