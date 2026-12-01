import { useEffect, useState } from 'preact/hooks';
import { onToast } from './lib.js';

export const Card = ({ title, kicker, action, children, class: cls = '' }) => (
  <section class={`card ${cls}`}>
    {(title || action) && (
      <header class="card-h">
        <div>
          {kicker && <span class="kicker">{kicker}</span>}
          {title && <h2>{title}</h2>}
        </div>
        {action}
      </header>
    )}
    {children}
  </section>
);

export const Rows = ({ rows }) => (
  <dl class="rows">
    {rows.filter(Boolean).map(([k, v]) => (
      <div class="row" key={k}>
        <dt>{k}</dt>
        <dd>{v ?? <span class="skel" />}</dd>
      </div>
    ))}
  </dl>
);

// Signal bars that "breathe" in when strength changes.
export const Bars = ({ n = 0, size = 'md' }) => (
  <span class={`bars bars-${size}`} aria-label={`${n} of 4 bars`}>
    {[1, 2, 3, 4].map((i) => <i key={i} class={i <= n ? 'on' : ''} style={{ '--i': i }} />)}
  </span>
);

// Spring switch. Optimistic: flips immediately, reverts if the request fails.
export function Toggle({ checked, onChange, label, disabled }) {
  const [busy, setBusy] = useState(false);
  const flip = async () => {
    if (busy || disabled) return;
    setBusy(true);
    try { await onChange(!checked); } finally { setBusy(false); }
  };
  return (
    <button role="switch" aria-checked={!!checked} class={`toggle ${checked ? 'on' : ''} ${busy ? 'busy' : ''}`} onClick={flip} disabled={disabled}>
      <span class="track"><span class="thumb" /></span>
      <span class="toggle-l">{label}</span>
    </button>
  );
}

export const Meter = ({ value = 0, max = 100, tone }) => {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return <div class={`meter ${tone || (pct > 85 ? 'bad' : pct > 60 ? 'warn' : '')}`}><span style={{ width: `${pct}%` }} /></div>;
};

export const Empty = ({ icon, title, children }) => (
  <div class="empty">
    <div class="empty-i">{icon}</div>
    <h3>{title}</h3>
    <div class="muted">{children}</div>
  </div>
);

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => onToast((t) => {
    setItems((x) => [...x, t]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== t.id)), 3200);
  }), []);
  return <div class="toaster">{items.map((t) => <div key={t.id} class={`toast ${t.kind}`}>{t.msg}</div>)}</div>;
}

export function Confirm({ open, title, body, danger, onOk, onCancel, okLabel = 'Confirm' }) {
  if (!open) return null;
  return (
    <div class="scrim" onClick={onCancel}>
      <div class="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p class="muted">{body}</p>
        <div class="dialog-a">
          <button class="btn ghost" onClick={onCancel}>Cancel</button>
          <button class={`btn ${danger ? 'danger' : 'primary'}`} onClick={onOk}>{okLabel}</button>
        </div>
      </div>
    </div>
  );
}

// Icons: tiny inline SVGs (no 157 KB icon font like the stock UI).
const I = (d) => (p) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" {...p}>{d}</svg>;
export const Icon = {
  home: I(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>),
  signal: I(<><path d="M4 20v-3M9 20v-7M14 20v-11M19 20V4" /></>),
  wifi: I(<><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r="1" /></>),
  sms: I(<><path d="M4 5h16v11H8l-4 4z" /><path d="M8 9.5h8M8 12.5h5" /></>),
  gear: I(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>),
  battery: I(<><rect x="2.5" y="7" width="17" height="10" rx="2" /><path d="M22 11v2" /></>),
  power: I(<><path d="M12 3v9" /><path d="M6.3 6.3a8 8 0 1 0 11.4 0" /></>),
  logout: I(<><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></>),
  trash: I(<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>),
  check: I(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  refresh: I(<><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>),
  copy: I(<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>),
  plug: I(<><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" /></>),
};
