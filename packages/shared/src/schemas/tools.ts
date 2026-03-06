import { z } from 'zod';

export const createTournamentDraftSchema = z.object({
  requesterType: z.enum(['human', 'agent']),
  requesterId: z.string(),
  clubId: z.string(),
  prompt: z.string().min(10),
});

export const proposePairingsSchema = z.object({
  requesterType: z.enum(['human', 'agent']),
  requesterId: z.string(),
  eventId: z.string(),
  constraints: z.object({
    groupSize: z.number().int().min(2).max(4).default(4),
  }),
});

export const generatePrintPackSchema = z.object({
  requesterType: z.enum(['human', 'agent']),
  requesterId: z.string(),
  eventId: z.string(),
});

export const scheduleMessageSchema = z.object({
  requesterType: z.enum(['human', 'agent']),
  requesterId: z.string(),
  channel: z.enum(['sms', 'email', 'push']),
  body: z.string().min(1),
  sendAt: z.string(),
});

export const syncWhooshPairingsSchema = z.object({
  requesterType: z.enum(['human', 'agent']),
  requesterId: z.string(),
  eventId: z.string(),
  approval_required: z.literal(true),
});
