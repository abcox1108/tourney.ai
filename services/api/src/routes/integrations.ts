import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { FakeGHINProvider } from '../integrations/ghin.js';
import { FakeWhooshProvider } from '../integrations/whoosh.js';

const ghin = new FakeGHINProvider();
const whoosh = new FakeWhooshProvider();

export async function integrationRoutes(app: FastifyInstance) {
  app.get('/integrations/ghin/:memberNumber', async (request) => {
    const { memberNumber } = z.object({ memberNumber: z.string() }).parse(request.params);
    const handicapIndex = await ghin.fetchHandicapIndex(memberNumber);
    return { memberNumber, handicapIndex, provider: 'fake-ghin' };
  });

  app.post('/integrations/whoosh/sync/:eventId', async (request) => {
    const { eventId } = z.object({ eventId: z.string() }).parse(request.params);
    const result = await whoosh.syncPairings(eventId);
    return result;
  });
}
