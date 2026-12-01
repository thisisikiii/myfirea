import { useState } from 'preact/hooks';
import { api, toList } from '../api.js';
import { usePoll, toast } from '../lib.js';
import { Card, Rows, Confirm } from '../components.jsx';

export default function Wifi() {
  const wifi = usePoll(api.wifi, 10000);
  const clients = usePoll(api.clients, 10000);
  const dhcp = usePoll(api.dhcp, 0);
  const [form, setForm] = useState(null);
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const w = wifi.data || {};
  const list = toList(clients.data?.devices);

  const edit = () => setForm({ ssid: w.ssid, password: w.password, ssid_broadcast: w.ssid_broadcast, max_sta_num: w.max_sta_num });
  const valid = form && form.ssid?.trim().length >= 1 && form.ssid.length <= 32 && (form.password || '').length >= 8 && form.password.length <= 63;

  const save = async () => {
    setConfirm(false);
    try {
      // Send the full current object with edits merged — the stock UI posts the whole wifi block.
      await api.wifiSet({ ...w, ...form, ssid: form.ssid.trim(), max_sta_num: Number(form.max_sta_num) });
      toast('Wi-Fi saved — clients will reconnect');
      setForm(null);
      wifi.refresh();
    } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <div class="grid">
      <Card kicker="Access point" title={w.ssid || '…'} action={!form && <button class="btn ghost sm" onClick={edit} disabled={!wifi.data}>Edit</button>}>
        {!form ? (
          <Rows rows={[
            ['Password', wifi.data && <span class="mono pw" onClick={() => setShow(!show)}>{show ? w.password : '••••••••'} <u>{show ? 'hide' : 'show'}</u></span>],
            ['Broadcast SSID', wifi.data && (w.ssid_broadcast ? 'Yes' : 'Hidden')],
            ['Channel', w.channel],
            ['Country', w.country_code],
            ['Max clients', w.max_sta_num],
            ['Client isolation', wifi.data && (w.isolation ? 'On' : 'Off')],
            ['TX power', w.power != null && `${w.power}%`],
          ]} />
        ) : (
          <form class="form" onSubmit={(e) => { e.preventDefault(); valid && setConfirm(true); }}>
            <label>SSID<input class="input" maxLength={32} value={form.ssid} onInput={(e) => setForm({ ...form, ssid: e.currentTarget.value })} /></label>
            <label>Password <span class="muted">(8–63 chars)</span><input class="input mono" type={show ? 'text' : 'password'} minLength={8} maxLength={63} value={form.password} onInput={(e) => setForm({ ...form, password: e.currentTarget.value })} /></label>
            <label class="inline"><input type="checkbox" checked={!!form.ssid_broadcast} onChange={(e) => setForm({ ...form, ssid_broadcast: e.currentTarget.checked ? 1 : 0 })} /> Broadcast SSID</label>
            <label>Max clients<input class="input" type="number" min={1} max={10} value={form.max_sta_num} onInput={(e) => setForm({ ...form, max_sta_num: e.currentTarget.value })} /></label>
            <div class="row-a">
              <button type="button" class="btn ghost" onClick={() => setForm(null)}>Cancel</button>
              <button class="btn primary" disabled={!valid}>Save</button>
            </div>
          </form>
        )}
      </Card>

      <Card kicker={`${list.length} connected`} title="Clients">
        <ul class="clients big-list">
          {list.map((c) => <li key={c.mac}><span class="dot" /><b>{c.name || 'Unknown'}</b><span class="mono muted">{c.ip}</span><span class="mono muted sm">{c.mac}</span></li>)}
          {clients.data && !list.length && <li class="muted">No clients connected</li>}
        </ul>
      </Card>

      {dhcp.data && (
        <Card kicker="LAN" title="DHCP">
          <Rows rows={Object.entries(dhcp.data).map(([k, v]) => [k.replace(/_/g, ' '), String(v)])} />
        </Card>
      )}

      <Confirm open={confirm} title="Apply Wi-Fi changes?" okLabel="Apply"
        body="Wi-Fi restarts and every client — including this browser if it's on Wi-Fi — disconnects briefly."
        onCancel={() => setConfirm(false)} onOk={save} />
    </div>
  );
}
