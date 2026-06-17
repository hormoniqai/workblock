import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { PHASES, PHASE_ORDER } from '../lib/phases';
import { getProfile, upsertProfile, getSessions, insertSession, migrateLocalSessions } from '../lib/db';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

const EXERCISES = [
  'Squat', 'Deadlift', 'Bench Press', 'Pull-up', 'Row', 'Overhead Press',
  'Lunge', 'Hip Thrust', 'RDL', 'Plank', 'Run', 'Cycle', 'Swim', 'Other',
];

export default function App() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState('dashboard');
  const [sessions, setSessions] = useState([]);
  const [profile, setProfile] = useState({ name: '', phase: 'base' });
  const [form, setForm] = useState({ effort: 5, exercises: [], note: '' });
  const [exInput, setExInput] = useState('');
  const [coach, setCoach] = useState('');
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;
    await migrateLocalSessions(user.id);
    const [p, s] = await Promise.all([getProfile(user.id), getSessions(user.id)]);
    if (p) setProfile({ name: p.name || '', phase: p.phase || 'base' });
    else {
      const nameFromMeta = user.user_metadata?.name || '';
      setProfile(prev => ({ ...prev, name: nameFromMeta }));
    }
    setSessions(s);
    setDataLoading(false);
  }, [user]);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  async function handleSaveSettings(e) {
    e.preventDefault();
    await upsertProfile(user.id, { name: profile.name, phase: profile.phase });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function addExercise() {
    if (!exInput.trim()) return;
    setForm(f => ({ ...f, exercises: [...f.exercises, { name: exInput.trim() }] }));
    setExInput('');
  }

  async function logSession() {
    if (!form.exercises.length) return alert('Add at least one exercise.');
    const { data } = await insertSession(user.id, {
      phase: profile.phase,
      effort: form.effort,
      exercises: form.exercises,
      note: form.note || null,
      date: new Date().toISOString(),
    });
    if (data) setSessions(prev => [data, ...prev]);
    setForm({ effort: 5, exercises: [], note: '' });
    setTab('dashboard');
  }

  async function getCoachTip() {
    setLoadingCoach(true);
    setCoach('');
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phase: profile.phase, sessions, name: profile.name || 'Athlete' }),
      });
      const data = await res.json();
      setCoach(data.text || data.error);
    } catch {
      setCoach('Failed to load recommendation.');
    }
    setLoadingCoach(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  if (loading || dataLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#555', fontSize: 14 }}>Loading…</p>
      </div>
    );
  }

  if (!user) return null;

  const phase = PHASES[profile.phase];
  const chartData = PHASE_ORDER.map(p => ({
    name: PHASES[p].label,
    sessions: sessions.filter(s => s.phase === p).length,
  }));
  const recentSessions = sessions.slice(0, 5);

  return (
    <div style={{ minHeight: '100vh', background: '#0f0f0f', color: '#f1f1f1', fontFamily: 'system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#1a1a1a', borderBottom: '1px solid #2a2a2a', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.5px' }}>WorkBlock</h1>
          <p style={{ margin: 0, fontSize: 12, color: '#555' }}>{profile.name || 'Athlete'}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {['dashboard', 'log', 'settings'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500,
              background: tab === t ? '#fff' : '#2a2a2a', color: tab === t ? '#000' : '#aaa',
            }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
          <button onClick={handleSignOut} style={{
            padding: '6px 14px', borderRadius: 8, border: '1px solid #2a2a2a', cursor: 'pointer',
            fontSize: 13, background: 'transparent', color: '#666',
          }}>Sign out</button>
        </div>
      </div>

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '24px 16px' }}>

        {/* DASHBOARD */}
        {tab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20, borderLeft: `4px solid ${phase?.color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ margin: 0, fontSize: 12, color: '#555', textTransform: 'uppercase', letterSpacing: 1 }}>Current phase</p>
                  <h2 style={{ margin: '4px 0', fontSize: 28, fontWeight: 800, color: phase?.color }}>{phase?.label}</h2>
                  <p style={{ margin: 0, fontSize: 14, color: '#bbb', maxWidth: 400 }}>{phase?.focus}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontSize: 12, color: '#555' }}>Weeks {phase?.weeks}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#555' }}>{sessions.length} sessions</p>
                </div>
              </div>
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {phase?.tips.map((tip, i) => (
                  <div key={i} style={{ fontSize: 13, color: '#aaa' }}>• {tip}</div>
                ))}
              </div>
            </div>

            <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>AI Coach</h3>
                <button onClick={getCoachTip} disabled={loadingCoach} style={{
                  padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  background: '#2a2a2a', color: '#fff', fontSize: 13,
                }}>
                  {loadingCoach ? 'Loading…' : 'Get tip'}
                </button>
              </div>
              {coach
                ? <p style={{ margin: 0, fontSize: 14, color: '#ccc', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{coach}</p>
                : <p style={{ margin: 0, fontSize: 13, color: '#555' }}>Hit &ldquo;Get tip&rdquo; for a personalised recommendation based on your recent sessions.</p>
              }
            </div>

            <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20 }}>
              <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Sessions by phase</h3>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#555" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#555" tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8 }} />
                  <Bar dataKey="sessions" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20 }}>
              <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Recent sessions</h3>
              {recentSessions.length === 0
                ? <p style={{ margin: 0, color: '#555', fontSize: 13 }}>No sessions yet. Log your first workout!</p>
                : recentSessions.map(s => (
                  <div key={s.id} style={{ padding: '12px 0', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>{s.exercises.map(e => e.name).join(', ')}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#555' }}>
                        {new Date(s.date).toLocaleDateString()} · {PHASES[s.phase]?.label} phase
                      </p>
                      {s.note && <p style={{ margin: '2px 0 0', fontSize: 12, color: '#555', fontStyle: 'italic' }}>{s.note}</p>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 20, fontWeight: 700 }}>{s.effort}</span>
                      <span style={{ fontSize: 12, color: '#555' }}>/10</span>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {/* LOG */}
        {tab === 'log' && (
          <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Log session</h2>

            <div>
              <label style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Effort (RPE 1–10)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <input type="range" min={1} max={10} value={form.effort}
                  onChange={e => setForm(f => ({ ...f, effort: Number(e.target.value) }))}
                  style={{ flex: 1 }} />
                <span style={{ fontSize: 24, fontWeight: 700, minWidth: 32, textAlign: 'center' }}>{form.effort}</span>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Exercises</label>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <select value={exInput} onChange={e => setExInput(e.target.value)} style={{
                  flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #333',
                  background: '#111', color: '#fff', fontSize: 14,
                }}>
                  <option value="">Select exercise…</option>
                  {EXERCISES.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
                <button onClick={addExercise} style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none', background: '#6366f1',
                  color: '#fff', cursor: 'pointer', fontWeight: 600,
                }}>Add</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {form.exercises.map((e, i) => (
                  <span key={i} style={{ background: '#2a2a2a', borderRadius: 20, padding: '4px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {e.name}
                    <button onClick={() => setForm(f => ({ ...f, exercises: f.exercises.filter((_, j) => j !== i) }))}
                      style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, fontSize: 14 }}>×</button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Note (optional)</label>
              <textarea value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                placeholder="How did it feel?" rows={3}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #333', background: '#111', color: '#fff', fontSize: 14, resize: 'vertical', boxSizing: 'border-box' }} />
            </div>

            <p style={{ margin: 0, fontSize: 13, color: '#555' }}>
              Logging to: <span style={{ color: phase?.color }}>{phase?.label} phase</span>
            </p>

            <button onClick={logSession} style={{
              padding: '12px', borderRadius: 10, border: 'none', background: '#6366f1',
              color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer',
            }}>Save session</button>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div style={{ background: '#1a1a1a', borderRadius: 12, padding: 20 }}>
            <h2 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 700 }}>Settings</h2>
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Your name</label>
                <input value={profile.name} onChange={e => setProfile(s => ({ ...s, name: e.target.value }))}
                  placeholder="Athlete" style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #333',
                    background: '#111', color: '#fff', fontSize: 14, boxSizing: 'border-box',
                  }} />
              </div>
              <div>
                <label style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Current training phase</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {PHASE_ORDER.map(p => (
                    <button key={p} type="button" onClick={() => setProfile(s => ({ ...s, phase: p }))} style={{
                      padding: '12px', borderRadius: 10,
                      border: `2px solid ${profile.phase === p ? PHASES[p].color : '#2a2a2a'}`,
                      background: profile.phase === p ? `${PHASES[p].color}22` : '#111',
                      color: profile.phase === p ? PHASES[p].color : '#888',
                      cursor: 'pointer', fontWeight: 600, fontSize: 14,
                    }}>
                      {PHASES[p].label}
                      <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2, color: '#555' }}>Weeks {PHASES[p].weeks}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 13, color: '#555', display: 'block' }}>Account</label>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#444' }}>{user.email}</p>
              </div>
              <button type="submit" style={{
                padding: '12px', borderRadius: 10, border: 'none', background: '#6366f1',
                color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer',
              }}>
                {saved ? '✓ Saved' : 'Save settings'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
