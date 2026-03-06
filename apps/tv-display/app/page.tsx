'use client';

import { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const EVENT_ID = process.env.NEXT_PUBLIC_DEMO_EVENT_ID ?? 'replace-with-seed-event-id';
const ROUND_ID = process.env.NEXT_PUBLIC_DEMO_ROUND_ID ?? 'replace-with-seed-round-id';

type Row = {
  playerId: string;
  grossTotal: number;
  netTotal: number;
  holesPlayed: number;
};

export default function TVDisplay() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      const data = await fetch(`${API_BASE}/api/leaderboard/${EVENT_ID}/${ROUND_ID}`).then((r) => r.json());
      setRows(data.rows);
      timer = setTimeout(load, 10000);
    };

    void load();
    return () => clearTimeout(timer);
  }, []);

  return (
    <main style={{ padding: 40 }}>
      <h1 style={{ fontSize: 62, letterSpacing: 1, marginBottom: 6 }}>Live Leaderboard</h1>
      <p style={{ fontSize: 24, opacity: 0.9, marginTop: 0, marginBottom: 26 }}>tourney.ai TV Mode</p>

      <table style={{ width: '100%', borderCollapse: 'collapse', background: 'rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
        <thead>
          <tr style={{ background: 'rgba(255,255,255,0.14)' }}>
            <th style={{ textAlign: 'left', padding: 18, fontSize: 22 }}>Player</th>
            <th style={{ textAlign: 'left', padding: 18, fontSize: 22 }}>Gross</th>
            <th style={{ textAlign: 'left', padding: 18, fontSize: 22 }}>Net</th>
            <th style={{ textAlign: 'left', padding: 18, fontSize: 22 }}>Holes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.playerId} style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
              <td style={{ padding: 18, fontSize: 28 }}>{i + 1}. {row.playerId}</td>
              <td style={{ padding: 18, fontSize: 28 }}>{row.grossTotal}</td>
              <td style={{ padding: 18, fontSize: 32, fontWeight: 700 }}>{row.netTotal}</td>
              <td style={{ padding: 18, fontSize: 28 }}>{row.holesPlayed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
