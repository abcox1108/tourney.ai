import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db.js';

export async function printRoutes(app: FastifyInstance) {
  app.get('/events/:eventId/print-pack', async (request) => {
    const { eventId } = z.object({ eventId: z.string() }).parse(request.params);
    const renderBase = process.env.RENDER_BASE_URL ?? 'http://localhost:4001';
    const groups = await prisma.group.findMany({
      where: { eventId },
      orderBy: { groupNumber: 'asc' },
    });

    return {
      eventId,
      scorecards: groups.map((group) => ({
        groupId: group.id,
        groupNumber: group.groupNumber,
        url: `${renderBase}/render/scorecard/${eventId}/${group.id}`,
      })),
      cartSigns: groups.map((group) => ({
        groupId: group.id,
        groupNumber: group.groupNumber,
        url: `${renderBase}/render/cart-sign/${eventId}/${group.id}`,
      })),
      pairingSheetUrl: `${renderBase}/render/pairing-sheet/${eventId}`,
    };
  });
}
