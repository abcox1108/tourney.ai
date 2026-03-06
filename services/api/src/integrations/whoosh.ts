export interface WhooshProvider {
  syncPairings(eventId: string): Promise<{ synced: boolean; provider: string }>;
}

export class FakeWhooshProvider implements WhooshProvider {
  async syncPairings(eventId: string): Promise<{ synced: boolean; provider: string }> {
    return { synced: true, provider: `fake-whoosh:${eventId}` };
  }
}
