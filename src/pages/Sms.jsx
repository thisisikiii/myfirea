import { useMemo, useState } from 'preact/hooks';
import { api } from '../api.js';
import { usePoll, parseSmsTime, relTime, toast } from '../lib.js';
import { Card, Empty, Icon, Confirm } from '../components.jsx';

// Expected payload (docs/SMS_API.md):
// { total, unread, messages: [{ id, from, time, text, read }] }
export default function Sms({ onUnread }) {
  const sms = usePoll(async () => {
    const r = await api.smsList();
    onUnread?.(r.unread ?? 0);
    return r;
  }, 10000);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const notInstalled = sms.error?.status === 404;
  const msgs = useMemo(() => {
    const list = (sms.data?.messages || []).map((m) => ({ ...m, date: parseSmsTime(m.time) }));
    return list
      .filter((m) => filter === 'all' || !m.read)
      .filter((m) => !q || `${m.from} ${m.text}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [sms.data, q, filter]);

  const openMsg = async (m) => {
    setOpen(open === m.id ? null : m.id);
    if (!m.read) {
      sms.setData({ ...sms.data, unread: Math.max(0, (sms.data.unread || 1) - 1), messages: sms.data.messages.map((x) => (x.id === m.id ? { ...x, read: 1 } : x)) });
      onUnread?.(Math.max(0, (sms.data.unread || 1) - 1));
      api.smsRead([m.id]).catch((e) => toast(e.message, 'bad'));
    }
  };

  const del = async (ids) => {
    setConfirmDel(null);
    try { await api.smsDelete(ids); toast(`Deleted ${ids.length} message${ids.length > 1 ? 's' : ''}`); sms.refresh(); }
    catch (e) { toast(e.message, 'bad'); }
  };

  const markAll = async () => {
    const ids = (sms.data?.messages || []).filter((m) => !m.read).map((m) => m.id);
    if (!ids.length) return;
    try { await api.smsRead(ids); toast('Marked all as read'); sms.refresh(); } catch (e) { toast(e.message, 'bad'); }
  };

  const copy = (t) => navigator.clipboard?.writeText(t).then(() => toast('Copied'), () => toast('Copy failed', 'bad'));
  // Only offer "copy code" when the message mentions a code keyword, and skip
  // digits that are part of dates/amounts (e.g. 31-12-2026, 50.000).
  const otp = (t) => {
    if (!/\b(otp|kode|code|pin|verif\w*|token|sandi)\b/i.test(t)) return null;
    // Manual neighbour check (no regex lookbehind — it breaks parsing on older iOS Safari).
    const re = /\d+/g;
    let m;
    while ((m = re.exec(t))) {
      const s = m[0], a = t[m.index - 1] || '', a2 = t[m.index - 2] || '', z = t[m.index + s.length] || '', z2 = t[m.index + s.length + 1] || '';
      const datePartBefore = /[\/.:]/.test(a) || (a === '-' && /\d/.test(a2));
      const datePartAfter = /[\-\/.:,]/.test(z) && /\d/.test(z2);
      if (s.length >= 4 && s.length <= 8 && !datePartBefore && !datePartAfter) return s;
    }
    return null;
  };

  if (notInstalled) {
    return (
      <Card>
        <Empty icon={<Icon.plug width="36" height="36" />} title="SMS service not installed">
          Stock firmware MIFI.V2.2.3 has no SMS API. Install <code>backend/sms-api</code> on the
          device via ADB (see <code>docs/SMS_API.md</code>) and this inbox lights up automatically.
        </Empty>
      </Card>
    );
  }

  return (
    <Card kicker={sms.data ? `${sms.data.total} messages · ${sms.data.unread} unread` : 'Loading…'} title="SMS inbox"
      action={<div class="row-a">
        <button class="btn ghost sm" onClick={markAll} title="Mark all read"><Icon.check /> Read all</button>
        <button class="btn ghost sm icon" onClick={sms.refresh} title="Refresh"><Icon.refresh /></button>
      </div>}>
      <div class="sms-tools">
        <input class="input" placeholder="Search sender or text…" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <div class="seg">
          {['all', 'unread'].map((f) => <button key={f} class={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
        </div>
      </div>

      {sms.error && !notInstalled && <p class="err">{sms.error.message}</p>}
      {sms.data && !msgs.length && <Empty icon={<Icon.sms width="36" height="36" />} title={q || filter !== 'all' ? 'No matches' : 'Inbox is empty'}>New messages appear here within 10 seconds.</Empty>}

      <ul class="sms-list">
        {msgs.map((m, i) => {
          const code = otp(m.text);
          const isOpen = open === m.id;
          return (
            <li key={m.id} class={`sms ${m.read ? '' : 'unread'} ${isOpen ? 'open' : ''}`} style={{ '--d': `${i * 30}ms` }}>
              <button class="sms-h" onClick={() => openMsg(m)} aria-expanded={isOpen}>
                <span class="avatar">{(m.from || '?').replace('+', '').slice(0, 2).toUpperCase()}</span>
                <span class="sms-m">
                  <span class="sms-top"><b>{m.from}</b><time title={m.date?.toLocaleString()}>{relTime(m.date)}</time></span>
                  <span class="sms-p">{m.text}</span>
                </span>
              </button>
              {isOpen && (
                <div class="sms-body">
                  <p>{m.text}</p>
                  <div class="row-a">
                    {code && <button class="btn primary sm" onClick={() => copy(code)}><Icon.copy /> Copy code {code}</button>}
                    <button class="btn ghost sm" onClick={() => copy(m.text)}><Icon.copy /> Copy text</button>
                    <button class="btn ghost sm danger-t" onClick={() => setConfirmDel([m.id])}><Icon.trash /> Delete</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <Confirm open={!!confirmDel} danger title="Delete message?" okLabel="Delete"
        body="It will be removed from the SIM/modem storage and can't be recovered."
        onCancel={() => setConfirmDel(null)} onOk={() => del(confirmDel)} />
    </Card>
  );
}
