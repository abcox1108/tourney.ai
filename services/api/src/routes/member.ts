import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db.js';

export async function memberRoutes(app: FastifyInstance) {
  app.post('/member/login', async (request, reply) => {
    const input = z.object({ inviteCode: z.string(), email: z.string().email() }).parse(request.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user || user.inviteCodeHash !== input.inviteCode) {
      return reply.code(401).send({ error: 'Invalid invite code or user' });
    }

    const player = await prisma.eventPlayer.findFirst({
      where: { userId: user.id },
      include: { group: true, event: { include: { rounds: true } } },
    });

    return { user, player };
  });

  app.get('/member/group/:groupId', async (request, reply) => {
    const { groupId } = z.object({ groupId: z.string() }).parse(request.params);
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        players: { include: { user: true } },
        round: { include: { course: { include: { holes: { orderBy: { number: 'asc' } } } } } },
      },
    });

    if (!group) return reply.code(404).send({ error: 'Group not found' });
    return group;
  });
}
