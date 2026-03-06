import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db.js';
import { registerLeaderboardSocket } from '../realtime/hub.js';

export async function leaderboardRoutes(app: FastifyInstance) {
  app.get('/leaderboard/:eventId/:roundId', async (request) => {
    const params = z.object({ eventId: z.string(), roundId: z.string() }).parse(request.params);
    const rows = await prisma.leaderboardProjection.findMany({
      where: { eventId: params.eventId, roundId: params.roundId },
      orderBy: [{ netTotal: 'asc' }, { grossTotal: 'asc' }],
    });

    return { rows, fallbackPollingSeconds: 10 };
  });

  app.get('/ws/leaderboard/:eventId', { websocket: true }, (socket, request) => {
    const params = z.object({ eventId: z.string() }).parse(request.params);
    registerLeaderboardSocket(params.eventId, socket);
    socket.send(JSON.stringify({ type: 'connected', eventId: params.eventId }));
  });
}
