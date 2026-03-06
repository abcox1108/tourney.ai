export interface GHINProvider {
  fetchHandicapIndex(memberNumber: string): Promise<number>;
}

export class FakeGHINProvider implements GHINProvider {
  async fetchHandicapIndex(memberNumber: string): Promise<number> {
    const seed = memberNumber.length;
    return 6 + (seed % 18) * 0.3;
  }
}
