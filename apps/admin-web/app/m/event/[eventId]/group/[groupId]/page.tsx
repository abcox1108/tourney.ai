export default function MobileDeepLinkPage({ params }: { params: { eventId: string; groupId: string } }) {
  return (
    <section className="space-y-3 rounded-xl border bg-white p-6">
      <h1 className="text-2xl font-semibold">Mobile Scoring Link</h1>
      <p>
        Event: <strong>{params.eventId}</strong>
      </p>
      <p>
        Group: <strong>{params.groupId}</strong>
      </p>
      <p className="text-slate-700">
        Open the tourney.ai mobile app and enter your invite code to access this group for live hole-by-hole scoring.
      </p>
    </section>
  );
}
