import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

type Session = {
  user: { id: string; email: string; displayName: string };
  player: { id: string; eventId: string; groupId: string; event: { rounds: Array<{ id: string }> } };
};

type GroupData = {
  id: string;
  players: Array<{ id: string; user: { displayName: string } }>;
  round: { course: { holes: Array<{ number: number; par: number }> } };
};

type QueueEvent = {
  id: string;
  eventId: string;
  roundId: string;
  groupId: string;
  playerId: string;
  holeNumber: number;
  grossStrokes: number;
  createdById: string;
  source: 'mobile';
};

export default function App() {
  const [inviteCode, setInviteCode] = useState('PLAYNOW');
  const [email, setEmail] = useState('member1@tourney.ai');
  const [session, setSession] = useState<Session | null>(null);
  const [group, setGroup] = useState<GroupData | null>(null);
  const [queue, setQueue] = useState<QueueEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<Array<{ playerId: string; netTotal: number }>>([]);
  const [status, setStatus] = useState('Ready');

  const queueKey = useMemo(() => (session ? `queue:${session.user.id}` : 'queue:anon'), [session]);

  useEffect(() => {
    AsyncStorage.getItem(queueKey).then((saved) => {
      if (saved) setQueue(JSON.parse(saved));
    });
  }, [queueKey]);

  useEffect(() => {
    AsyncStorage.setItem(queueKey, JSON.stringify(queue));
  }, [queue, queueKey]);

  useEffect(() => {
    if (!session) return;

    let timer: ReturnType<typeof setTimeout>;
    const roundId = session.player.event.rounds[0]?.id;
    if (!roundId) return;

    const poll = async () => {
      try {
        const rows = await fetch(`${API_BASE}/api/leaderboard/${session.player.eventId}/${roundId}`).then((r) => r.json());
        setLeaderboard(rows.rows ?? []);
      } finally {
        timer = setTimeout(poll, 10000);
      }
    };

    const wsBase = API_BASE.replace('http://', 'ws://').replace('https://', 'wss://');
    const ws = new WebSocket(`${wsBase}/api/ws/leaderboard/${session.player.eventId}`);
    ws.onmessage = (message) => {
      const payload = JSON.parse(message.data as string);
      if (payload.type === 'leaderboard.updated') {
        setLeaderboard(payload.leaderboard);
      }
    };

    void poll();

    return () => {
      clearTimeout(timer);
      ws.close();
    };
  }, [session]);

  async function login() {
    const data = await fetch(`${API_BASE}/api/member/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteCode, email }),
    }).then((r) => r.json());

    setSession(data);
    setStatus('Logged in');

    const groupData = await fetch(`${API_BASE}/api/member/group/${data.player.groupId}`).then((r) => r.json());
    setGroup(groupData);

    const roundId = data.player.event.rounds[0]?.id;
    const rows = await fetch(`${API_BASE}/api/leaderboard/${data.player.eventId}/${roundId}`).then((r) => r.json());
    setLeaderboard(rows.rows ?? []);
  }

  async function addScore(holeNumber: number, gross: number) {
    if (!session) return;
    const event: QueueEvent = {
      id: `mob-${Date.now()}-${holeNumber}`,
      eventId: session.player.eventId,
      roundId: session.player.event.rounds[0].id,
      groupId: session.player.groupId,
      playerId: session.player.id,
      holeNumber,
      grossStrokes: gross,
      createdById: session.user.id,
      source: 'mobile',
    };
    setQueue((q) => [...q, event]);
    setStatus(`Queued score for hole ${holeNumber}`);
  }

  async function syncQueue() {
    if (queue.length === 0) {
      setStatus('Queue is empty');
      return;
    }

    try {
      const result = await fetch(`${API_BASE}/api/scoring/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: queue }),
      }).then((r) => r.json());

      const accepted = new Set(
        result.results
          .filter((entry: { status: string }) => entry.status === 'accepted' || entry.status === 'duplicate')
          .map((entry: { id: string }) => entry.id),
      );
      setQueue((q) => q.filter((e) => !accepted.has(e.id)));
      setStatus(`Synced ${accepted.size} events`);
    } catch {
      setStatus('Offline or API unavailable; scores remain queued');
    }
  }

  if (!session) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 20, backgroundColor: '#f3f8f7' }}>
        <StatusBar style="dark" />
        <Text style={{ fontSize: 30, fontWeight: '600', marginBottom: 18 }}>tourney.ai</Text>
        <Text style={{ marginBottom: 6 }}>Invite Code</Text>
        <TextInput value={inviteCode} onChangeText={setInviteCode} style={{ borderWidth: 1, padding: 10, marginBottom: 12 }} />
        <Text style={{ marginBottom: 6 }}>Email</Text>
        <TextInput value={email} onChangeText={setEmail} style={{ borderWidth: 1, padding: 10, marginBottom: 16 }} autoCapitalize="none" />
        <TouchableOpacity onPress={login} style={{ backgroundColor: '#0f766e', padding: 12, borderRadius: 8 }}>
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>Enter Event</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <StatusBar style="dark" />
      <ScrollView style={{ padding: 16 }}>
        <Text style={{ fontSize: 24, fontWeight: '600' }}>Welcome, {session.user.displayName}</Text>
        <Text style={{ marginBottom: 10 }}>Group ID: {session.player.groupId}</Text>

        <TouchableOpacity onPress={syncQueue} style={{ backgroundColor: '#0e7490', padding: 10, borderRadius: 8, marginBottom: 16 }}>
          <Text style={{ color: '#fff', textAlign: 'center' }}>Sync Offline Queue ({queue.length})</Text>
        </TouchableOpacity>

        <Text style={{ fontWeight: '700', marginBottom: 8 }}>Hole-by-hole scoring</Text>
        {group?.round.course.holes.map((hole) => (
          <View key={hole.number} style={{ flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <Text style={{ width: 60 }}>Hole {hole.number}</Text>
            {[3, 4, 5, 6, 7, 8].map((gross) => (
              <TouchableOpacity
                key={gross}
                onPress={() => addScore(hole.number, gross)}
                style={{ borderWidth: 1, borderColor: '#cbd5e1', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
              >
                <Text>{gross}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <Text style={{ fontWeight: '700', marginTop: 16 }}>Live Leaderboard</Text>
        {leaderboard.map((row) => (
          <Text key={row.playerId}>{row.playerId}: {row.netTotal}</Text>
        ))}

        <Text style={{ marginTop: 16, color: '#475569' }}>{status}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
