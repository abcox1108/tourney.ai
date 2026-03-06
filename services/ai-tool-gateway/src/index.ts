import crypto from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import {
  createTournamentDraftSchema,
  proposePairingsSchema,
  generatePrintPackSchema,
  scheduleMessageSchema,
  syncWhooshPairingsSchema,
} from '@tourney/shared';

const app = Fastify({ logger: true });
const prisma = new PrismaClient();
app.register(cors, { origin: true });

function hashPayload(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

async function writeAuditLog(requesterType: string, requesterId: string, action: string, payload: unknown, result: unknown) {
  await prisma.auditLog.create({
    data: {
      requesterType,
      requesterId,
      action,
      payloadHash: hashPayload(payload),
      result: result as object,
    },
  });
}

app.post('/tools/create_tournament_draft', async (request) => {
  const input = createTournamentDraftSchema.parse(request.body);
  const result = {
    draft: {
      name: 'AI Draft Tournament',
      format: 'STROKE_PLAY',
      flights: ['Championship', 'Member'],
    },
    deterministic_required: true,
  };
  await writeAuditLog(input.requesterType, input.requesterId, 'create_tournament_draft', input, result);
  return result;
});

app.post('/tools/propose_pairings', async (request) => {
  const input = proposePairingsSchema.parse(request.body);
  const result = {
    eventId: input.eventId,
    groupSize: input.constraints.groupSize,
    proposal: 'Pairings proposal generated from current roster ordering.',
  };
  await writeAuditLog(input.requesterType, input.requesterId, 'propose_pairings', input, result);
  return result;
});

app.post('/tools/generate_print_pack', async (request) => {
  const input = generatePrintPackSchema.parse(request.body);
  const apiBase = process.env.API_BASE_URL ?? 'http://localhost:4000';
  const result = {
    eventId: input.eventId,
    printPackUrl: `${apiBase}/api/events/${input.eventId}/print-pack`,
  };
  await writeAuditLog(input.requesterType, input.requesterId, 'generate_print_pack', input, result);
  return result;
});

app.post('/tools/schedule_message', async (request) => {
  const input = scheduleMessageSchema.parse(request.body);
  const result = { queued: false, stub: true, reason: 'Messaging provider not configured in MVP.' };
  await writeAuditLog(input.requesterType, input.requesterId, 'schedule_message', input, result);
  return result;
});

app.post('/tools/sync_whoosh_pairings', async (request) => {
  const input = syncWhooshPairingsSchema.parse(request.body);
  const result = {
    synced: false,
    stub: true,
    approval_required: true,
    reason: 'Manual staff approval required before tee-sheet sync.',
  };
  await writeAuditLog(input.requesterType, input.requesterId, 'sync_whoosh_pairings', input, result);
  return result;
});

const port = Number(process.env.GATEWAY_PORT ?? 4002);
app.listen({ host: '0.0.0.0', port }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
