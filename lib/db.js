import { supabase } from './supabase';

export async function getProfile(userId) {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return data;
}

export async function upsertProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...updates, updated_at: new Date().toISOString() });
  return { data, error };
}

export async function getSessions(userId) {
  const { data } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });
  return data || [];
}

export async function insertSession(userId, session) {
  const { data, error } = await supabase
    .from('sessions')
    .insert({ user_id: userId, ...session })
    .select()
    .single();
  return { data, error };
}

// Migrates any locally stored sessions to Supabase and clears localStorage
export async function migrateLocalSessions(userId) {
  const SESSIONS_KEY = 'wt_sessions';
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return;
    const local = JSON.parse(raw);
    if (!local.length) return;

    const rows = local.map(s => ({
      user_id: userId,
      phase: s.phase,
      effort: s.effort,
      exercises: s.exercises,
      note: s.note || null,
      date: s.date || new Date().toISOString(),
    }));

    await supabase.from('sessions').insert(rows);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem('wt_settings');
  } catch {
    // silently skip — don't block login on migration failure
  }
}
