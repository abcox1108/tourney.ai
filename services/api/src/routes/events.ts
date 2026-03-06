import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db.js';

const createEventSchema = z.object({
  clubId: z.string(),
  name: z.string().min(3),
  format: z.enum(['STROKE_PLAY', 'SCRAMBLE', 'BEST_BALL']),
  inviteCode: z.string().min(4),
  startDate: z.string(),
  endDate: z.string(),
  courseId: z.string(),
  teeSetId: z.string(),
});

export async function eventRoutes(app: FastifyInstance) {
  app.get('/health', async () => ({ ok: true }));

  app.post('/events', async (request, reply) => {
    const input = createEventSchema.parse(request.body);
    const event = await prisma.event.create({
      data: {
        clubId: input.clubId,
        name: input.name,
        format: input.format,
        inviteCode: input.inviteCode,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        rounds: {
          create: {
            roundNumber: 1,
            courseId: input.courseId,
            teeSetId: input.teeSetId,
            startsAt: new Date(input.startDate),
          },
        },
      },
      include: { rounds: true },
    });

    return reply.code(201).send(event);
  });

  app.get('/events/:eventId', async (request, reply) => {
    const params = z.object({ eventId: z.string() }).parse(request.params);
    const event = await prisma.event.findUnique({
      where: { id: params.eventId },
      include: {
        rounds: true,
        groups: true,
        players: {
          include: { user: true },
        },
      },
    });

    if (!event) return reply.code(404).send({ error: 'Event not found' });
    return event;
  });

  app.post('/events/:eventId/pairings/generate', async (request, reply) => {
    const params = z.object({ eventId: z.string() }).parse(request.params);
    const body = z.object({ groupSize: z.number().int().min(2).max(4).default(4) }).parse(request.body ?? {});

    const event = await prisma.event.findUnique({ where: { id: params.eventId }, include: { rounds: true, players: true } });
    if (!event || !event.rounds[0]) return reply.code(404).send({ error: 'Event or round not found' });

    const round = event.rounds[0];

    await prisma.group.deleteMany({ where: { roundId: round.id } });

    const groups = [] as { id: string; groupNumber: number }[];
    for (let i = 0; i < event.players.length; i += body.groupSize) {
      const chunk = event.players.slice(i, i + body.groupSize);
      const group = await prisma.group.create({
        data: {
          eventId: event.id,
          roundId: round.id,
          groupNumber: groups.length + 1,
          teeTime: new Date(round.startsAt.getTime() + groups.length * 10 * 60000),
        },
      });
      groups.push({ id: group.id, groupNumber: group.groupNumber });

      await prisma.eventPlayer.updateMany({
        where: { id: { in: chunk.map((p) => p.id) } },
        data: { groupId: group.id },
      });
    }

    return { groupsCreated: groups.length, groups };
  });
}
