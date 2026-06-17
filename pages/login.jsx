import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export default function Login() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace('/');
  }, [user, loading, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (error) setError(error.message);
      else setMessage('Check your email to confirm your account, then log in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.replace('/');
    }

    setSubmitting(false);
  }

  if (loading) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>WorkBlock</h1>
          <p style={{ margin: '8px 0 0', color: '#555', fontSize: 14 }}>Training cycle tracker</p>
        </div>

        <div style={{ background: '#1a1a1a', borderRadius: 16, padding: 28 }}>
          <div style={{ display: 'flex', marginBottom: 24, background: '#111', borderRadius: 10, padding: 4 }}>
            {['login', 'signup'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); setMessage(''); }} style={{
                flex: 1, padding: '8px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 500,
                background: mode === m ? '#fff' : 'transparent', color: mode === m ? '#000' : '#666',
              }}>
                {m === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <input
                type="text" placeholder="Your name" value={name}
                onChange={e => setName(e.target.value)} required
                style={inputStyle}
              />
            )}
            <input
              type="email" placeholder="Email" value={email}
              onChange={e => setEmail(e.target.value)} required
              style={inputStyle}
            />
            <input
              type="password" placeholder="Password" value={password}
              onChange={e => setPassword(e.target.value)} required minLength={6}
              style={inputStyle}
            />

            {error && <p style={{ margin: 0, color: '#ef4444', fontSize: 13 }}>{error}</p>}
            {message && <p style={{ margin: 0, color: '#10b981', fontSize: 13 }}>{message}</p>}

            <button type="submit" disabled={submitting} style={{
              padding: '12px', borderRadius: 10, border: 'none', background: '#6366f1',
              color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 4,
              opacity: submitting ? 0.7 : 1,
            }}>
              {submitting ? '…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: 10, border: '1px solid #2a2a2a',
  background: '#111', color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none',
};
