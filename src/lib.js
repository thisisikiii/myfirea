import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { POLL_MS } from './config.js';

// Polls `fn` every `ms`; pauses while the tab is hidden (saves MiFi CPU + battery).
export function usePoll(fn, ms = POLL_MS, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const refresh = useCallback(async () => {
    try {
      setData(await fnRef.current());
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    let id;
    const tick = () => { if (!document.hidden) refresh(); };
    tick();
    if (ms) id = setInterval(tick, ms);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, deps);

  return { data, error, refresh, setData };
}

export const fmtBytes = (n) => {
  n = Number(n) || 0;
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 && i ? 1 : 0)} ${u[i]}`;
};

export const fmtUptime = (sec) => {
  sec = Number(sec) || 0;
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m ${sec % 60}s`;
};

// RSRP (dBm) → 0..4 bars, using common LTE thresholds.
export const rsrpBars = (rsrp) => {
  const v = Number(rsrp);
  if (!v) return 0;
  return v >= -85 ? 4 : v >= -95 ? 3 : v >= -105 ? 2 : v >= -115 ? 1 : 0;
};
export const rsrpLabel = (b) => ['No signal', 'Weak', 'Fair', 'Good', 'Excellent'][b];

// Accepts ISO strings and the modem's "yy/MM/dd,hh:mm:ss+zz" format.
export const parseSmsTime = (t) => {
  if (!t) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{2}),(\d{2}):(\d{2}):(\d{2})([+-]\d+)?/.exec(t);
  if (m) {
    const tzMin = (Number(m[7] || 0) * 15);
    const utc = Date.UTC(2000 + +m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) - tzMin * 60000;
    return new Date(utc);
  }
  const d = new Date(t);
  return isNaN(d) ? null : d;
};

export const relTime = (d) => {
  if (!d) return '';
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

// Tiny global toast bus.
const listeners = new Set();
export const toast = (msg, kind = 'ok') => listeners.forEach((l) => l({ msg, kind, id: Math.random() }));
export const onToast = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
