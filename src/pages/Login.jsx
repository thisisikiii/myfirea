import { useState } from 'preact/hooks';
import { api } from '../api.js';

export default function Login({ onDone }) {
  const [u, setU] = useState('admin');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!u || !p) return setErr('Enter username and password');
    setBusy(true); setErr('');
    try {
      const r = await api.login(u, p);
      if (r && (r.result === -1 || r.success === false || r.code > 0)) throw new Error('Wrong username or password');
      onDone();
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };

  return (
    <div class="login">
      <form class="card login-card" onSubmit={submit}>
        <div class="logo">MyFi</div>
        <p class="muted">Sign in to your QC03 hotspot</p>
        <label>Username<input class="input" autocomplete="username" value={u} onInput={(e) => setU(e.currentTarget.value)} /></label>
        <label>Password<input class="input" type="password" autocomplete="current-password" value={p} onInput={(e) => setP(e.currentTarget.value)} /></label>
        {err && <p class="err shake">{err}</p>}
        <button class="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
