import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { renderClubClassicScorecard } from './templates/scorecard.js';
import { renderCartSign } from './templates/cartSign.js';
import { renderPairingSheet } from './templates/pairingSheet.js';

const app = Fastify({ logger: true });
const prisma = new PrismaClient();

app.register(cors, { origin: true });

async function getEventWithGroups(eventId: string) {
  return prisma.event.findUnique({
    where: { id: eventId },
    include: {
      groups: {
        include: {
          players: {
            include: { user: true },
          },
        },
        orderBy: { groupNumber: 'asc' },
      },
    },
  });
}

app.get('/render/scorecard/:eventId/:groupId', async (request, reply) => {
  const { eventId, groupId } = request.params as { eventId: string; groupId: string };
  const event = await getEventWithGroups(eventId);
  if (!event) return reply.code(404).send({ error: 'Event not found' });
  const group = event.groups.find((g) => g.id === groupId);
  if (!group) return reply.code(404).send({ error: 'Group not found' });

  const qrUrl = `http://localhost:3000/m/event/${event.id}/group/${group.id}`;
  const pdf = await renderClubClassicScorecard(
    event.name,
    group.groupNumber,
    group.players.map((p) => p.user.displayName),
    qrUrl,
  );
  reply.type('application/pdf').header('Content-Disposition', `attachment; filename="${eventId}-group-${group.groupNumber}-scorecard.pdf"`);
  return pdf;
});

app.get('/render/cart-sign/:eventId/:groupId', async (request, reply) => {
  const { eventId, groupId } = request.params as { eventId: string; groupId: string };
  const event = await getEventWithGroups(eventId);
  if (!event) return reply.code(404).send({ error: 'Event not found' });
  const group = event.groups.find((g) => g.id === groupId);
  if (!group) return reply.code(404).send({ error: 'Group not found' });

  const pdf = await renderCartSign(event.name, group.groupNumber, group.players.map((p) => p.user.displayName));
  reply.type('application/pdf').header('Content-Disposition', `attachment; filename="${eventId}-group-${group.groupNumber}-cart-sign.pdf"`);
  return pdf;
});

app.get('/render/pairing-sheet/:eventId', async (request, reply) => {
  const eventId = (request.params as { eventId: string }).eventId;
  const event = await getEventWithGroups(eventId);
  if (!event) return reply.code(404).send({ error: 'Event not found' });

  const pdf = await renderPairingSheet(
    event.name,
    event.groups.map((group) => ({
      groupNumber: group.groupNumber,
      teeTime: group.teeTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      players: group.players.map((p) => p.user.displayName),
    })),
  );

  reply.type('application/pdf').header('Content-Disposition', `attachment; filename="${eventId}-pairing-sheet.pdf"`);
  return pdf;
});

const port = Number(process.env.RENDER_PORT ?? 4001);
app.listen({ host: '0.0.0.0', port }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
