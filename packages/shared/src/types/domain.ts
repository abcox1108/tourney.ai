export type LeaderboardRow = {
  playerId: string;
  displayName: string;
  grossTotal: number;
  netTotal: number;
  teamName?: string | null;
  teamTotal: number;
  holesPlayed: number;
};
