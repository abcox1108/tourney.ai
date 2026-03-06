import Link from 'next/link';

const demoEventId = process.env.NEXT_PUBLIC_DEMO_EVENT_ID ?? 'replace-with-seed-event-id';
const demoRoundId = process.env.NEXT_PUBLIC_DEMO_ROUND_ID ?? 'replace-with-seed-round-id';

export default function Home() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">tourney.ai Admin Console</h1>
        <p className="text-slate-700">Tournament setup, scoring control, pairings, print pack, and leaderboard.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Link className="rounded-xl border bg-white p-4 shadow-sm" href="/event/new">Create Event Wizard</Link>
        <Link className="rounded-xl border bg-white p-4 shadow-sm" href="/ai-draft">AI Draft Placeholder</Link>
        <Link
          className="rounded-xl border bg-white p-4 shadow-sm"
          href={`/leaderboard/${demoEventId}/${demoRoundId}`}
        >
          Live Leaderboard
        </Link>
        <a className="rounded-xl border bg-white p-4 shadow-sm" href="http://localhost:3001" target="_blank">
          TV Display
        </a>
      </div>
    </div>
  );
}
