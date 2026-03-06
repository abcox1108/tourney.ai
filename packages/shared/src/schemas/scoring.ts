import { z } from 'zod';

export const scoreEventInputSchema = z.object({
  id: z.string().min(8),
  eventId: z.string().min(5),
  roundId: z.string().min(5),
  groupId: z.string().min(5),
  playerId: z.string().min(5),
  holeNumber: z.number().int().min(1).max(18),
  grossStrokes: z.number().int().min(1).max(15),
  createdById: z.string().min(5),
  source: z.enum(['mobile', 'admin']),
});

export const syncBatchSchema = z.object({
  events: z.array(scoreEventInputSchema).min(1),
});

export type ScoreEventInput = z.infer<typeof scoreEventInputSchema>;
