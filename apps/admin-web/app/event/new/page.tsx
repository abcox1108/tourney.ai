'use client';

import { useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function NewEventPage() {
  const [status, setStatus] = useState<string>('');
  const [eventId, setEventId] = useState<string>('');

  async function onCreate(formData: FormData) {
    setStatus('Creating event...');
    const payload = {
      clubId: formData.get('clubId'),
      name: formData.get('name'),
      format: formData.get('format'),
      inviteCode: formData.get('inviteCode'),
      startDate: formData.get('startDate'),
      endDate: formData.get('endDate'),
      courseId: formData.get('courseId'),
      teeSetId: formData.get('teeSetId'),
    };

    const created = await fetch(`${API_BASE}/api/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json());

    setEventId(created.id);
    setStatus(`Event created: ${created.name}`);
  }

  async function generatePairings() {
    if (!eventId) return;
    setStatus('Generating pairings...');
    const res = await fetch(`${API_BASE}/api/events/${eventId}/pairings/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupSize: 4 }),
    }).then((r) => r.json());
    setStatus(`Groups created: ${res.groupsCreated}`);
  }

  async function openPrintPack() {
    if (!eventId) return;
    const pack = await fetch(`${API_BASE}/api/events/${eventId}/print-pack`).then((r) => r.json());
    pack.scorecards.forEach((item: { url: string }) => window.open(item.url, '_blank'));
    pack.cartSigns.forEach((item: { url: string }) => window.open(item.url, '_blank'));
    window.open(pack.pairingSheetUrl, '_blank');
    setStatus('Opened Print Pack assets in new tabs');
  }

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">Create Event Wizard</h1>

      <form action={onCreate} className="grid gap-3 rounded-xl border bg-white p-4 shadow-sm md:grid-cols-2">
        <input name="clubId" placeholder="Club ID" className="rounded border p-2" required />
        <input name="name" defaultValue="Club Classic" placeholder="Event Name" className="rounded border p-2" required />
        <select name="format" className="rounded border p-2">
          <option value="STROKE_PLAY">Stroke Play</option>
          <option value="SCRAMBLE">Scramble</option>
          <option value="BEST_BALL">Best Ball</option>
        </select>
        <input name="inviteCode" defaultValue="PLAYNOW" placeholder="Invite Code" className="rounded border p-2" required />
        <input name="startDate" type="datetime-local" className="rounded border p-2" required />
        <input name="endDate" type="datetime-local" className="rounded border p-2" required />
        <input name="courseId" placeholder="Course ID" className="rounded border p-2" required />
        <input name="teeSetId" placeholder="Tee Set ID" className="rounded border p-2" required />
        <button className="col-span-full rounded bg-jade p-2 font-medium text-white" type="submit">
          Create Event
        </button>
      </form>

      <div className="flex gap-3">
        <button onClick={generatePairings} className="rounded bg-ink px-4 py-2 text-white" type="button">
          Generate Pairings
        </button>
        <button onClick={openPrintPack} className="rounded border px-4 py-2" type="button">
          Print Pack
        </button>
      </div>

      <p className="text-sm text-slate-700">{status}</p>
      {eventId && <p className="text-xs text-slate-500">Event ID: {eventId}</p>}
    </section>
  );
}
