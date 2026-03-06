export default function AIDraftPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">AI Tournament Draft (Placeholder)</h1>
      <div className="rounded-xl border bg-white p-4">
        <p className="text-sm text-slate-700">
          AI may propose event setup drafts, but deterministic rules in API remain authoritative.
        </p>
        <pre className="mt-3 overflow-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
{`POST /tools/create_tournament_draft
{
  "requesterType": "human",
  "requesterId": "admin-1",
  "clubId": "club-1",
  "prompt": "Draft a one-day invitational"
}`}
        </pre>
      </div>
    </section>
  );
}
