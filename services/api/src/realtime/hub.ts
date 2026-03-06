import type { WebSocket } from '@fastify/websocket';

const leaderboardSockets = new Map<string, Set<WebSocket>>();

export function registerLeaderboardSocket(eventId: string, socket: WebSocket): void {
  if (!leaderboardSockets.has(eventId)) leaderboardSockets.set(eventId, new Set());
  leaderboardSockets.get(eventId)?.add(socket);

  socket.on('close', () => {
    leaderboardSockets.get(eventId)?.delete(socket);
  });
}

export function publishLeaderboard(eventId: string, payload: unknown): void {
  const sockets = leaderboardSockets.get(eventId);
  if (!sockets) return;

  for (const socket of sockets) {
    if (socket.readyState === 1) {
      socket.send(JSON.stringify(payload));
    }
  }
}
