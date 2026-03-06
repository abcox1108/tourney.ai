'use client';

import { useEffect, useMemo, useState } from 'react';

type Row = {
  playerId: string;
  grossTotal: number;
  netTotal: number;
  teamTotal: number;
  holesPlayed: number;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function LeaderboardPage({ params }: { params: { eventId: string; roundId: string } }) {
  const [rows, setRows] = useState<Row[]>([]);

  const wsUrl = useMemo(() => {
    const http = new URL(API_BASE);
    const proto = http.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${http.host}/api/ws/leaderboard/${params.eventId}`;
  }, [params.eventId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const fetchFallback = async () => {
      const data = await fetch(`${API_BASE}/api/leaderboard/${params.eventId}/${params.roundId}`).then((r) => r.json());
      setRows(data.rows);
      timer = setTimeout(fetchFallback, (data.fallbackPollingSeconds ?? 10) * 1000);
    };

    const ws = new WebSocket(wsUrl);
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data as string);
      if (data.type === 'leaderboard.updated') setRows(data.leaderboard);
    };
    ws.onerror = () => {
      void fetchFallback();
    };

    void fetchFallback();

    return () => {
      clearTimeout(timer);
      ws.close();
    };
  }, [params.eventId, params.roundId, wsUrl]);

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">Live Leaderboard</h1>
      <div className="overflow-hidden rounded-xl border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>
              <th className="p-2">Player ID</th>
              <th className="p-2">Gross</th>
              <th className="p-2">Net</th>
              <th className="p-2">Team</th>
              <th className="p-2">Holes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.playerId} className="border-t">
                <td className="p-2">{row.playerId}</td>
                <td className="p-2">{row.grossTotal}</td>
                <td className="p-2 font-semibold">{row.netTotal}</td>
                <td className="p-2">{row.teamTotal}</td>
                <td className="p-2">{row.holesPlayed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
