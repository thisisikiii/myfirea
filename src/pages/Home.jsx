import { api, toList } from '../api.js';
import { usePoll, fmtBytes, fmtUptime, rsrpBars, rsrpLabel, toast } from '../lib.js';
import { Card, Rows, Bars, Toggle, Meter, Icon } from '../components.jsx';

export default function Home({ go, unread }) {
  const net = usePoll(api.network);
  const traffic = usePoll(api.traffic);
  const plan = usePoll(api.trafficSettings, 60000);
  const wifi = usePoll(api.wifi, 10000);
  const clients = usePoll(api.clients, 10000);
  const sw = usePoll(async () => {
    const [d, w, u] = await Promise.all([api.dataGet(), api.wifiToggleGet(), api.usbGet()]);
    return { data: d.data_enable, wifi: w.wifi_enable, usb: u.usb_enable };
  }, 15000);

  const n = net.data || {};
  const bars = rsrpBars(n.rsrp);
  const used = traffic.data ? Number(traffic.data.rx_bytes) + Number(traffic.data.tx_bytes) : null;
  const limitGB = plan.data?.enable ? plan.data.total_limit_usage : 0;
  const list = toList(clients.data?.devices);

  const setSwitch = (key, fn, label) => async (on) => {
    sw.setData({ ...sw.data, [key]: on ? 1 : 0 }); // optimistic
    try { await fn(on); toast(`${label} ${on ? 'on' : 'off'}`); }
    catch (e) { sw.setData({ ...sw.data, [key]: on ? 0 : 1 }); toast(e.message, 'bad'); }
  };

  return (
    <div class="grid">
      <Card class="hero span-2" kicker={n.rat || 'Mobile'} title={n.operator || 'Connecting…'}
        action={<Bars n={bars} size="lg" />}>
        <div class="hero-stats">
          <div><span class="big">{n.rsrp ?? '–'}</span><span class="unit">dBm</span><label>RSRP · {rsrpLabel(bars)}</label></div>
          <div><span class="big">{n.sinr ?? '–'}</span><span class="unit">dB</span><label>SINR</label></div>
          <div><span class="big">B{n.band ?? '–'}</span><label>Band</label></div>
          <div><span class="big mono">{n.wan_ip || '–'}</span><label>WAN IP</label></div>
        </div>
      </Card>

      <Card kicker="This cycle" title="Data usage">
        <div class="usage">
          <span class="big">{used == null ? '–' : fmtBytes(used)}</span>
          {limitGB > 0 && <span class="muted"> of {limitGB} GB</span>}
        </div>
        {limitGB > 0 && <Meter value={used / 1073741824} max={limitGB} />}
        <Rows rows={[
          ['↓ Download', traffic.data && fmtBytes(traffic.data.rx_bytes)],
          ['↑ Upload', traffic.data && fmtBytes(traffic.data.tx_bytes)],
          ['Session', traffic.data && fmtUptime(traffic.data.connected_time)],
        ]} />
      </Card>

      <Card kicker="Quick actions" title="Switches">
        <div class="switches">
          <Toggle label="Mobile data" checked={sw.data?.data} disabled={!sw.data} onChange={setSwitch('data', api.dataSet, 'Mobile data')} />
          <Toggle label="Wi-Fi" checked={sw.data?.wifi} disabled={!sw.data} onChange={setSwitch('wifi', api.wifiToggleSet, 'Wi-Fi')} />
          <Toggle label="USB tethering" checked={sw.data?.usb} disabled={!sw.data} onChange={setSwitch('usb', api.usbSet, 'USB')} />
        </div>
      </Card>

      <Card kicker="Wi-Fi" title={wifi.data?.ssid || '…'} action={<button class="btn ghost sm" onClick={() => go('wifi')}>Manage</button>}>
        <Rows rows={[
          ['Clients', wifi.data && `${wifi.data.connected_num} / ${wifi.data.max_sta_num}`],
          ['Channel', wifi.data?.channel],
        ]} />
        <ul class="clients">
          {list.map((c) => (
            <li key={c.mac}><span class="dot" /><b>{c.name || 'Unknown'}</b><span class="mono muted">{c.ip}</span></li>
          ))}
        </ul>
      </Card>

      <Card kicker="Inbox" title="SMS" action={<button class="btn ghost sm" onClick={() => go('sms')}>Open</button>}>
        <button class="sms-teaser" onClick={() => go('sms')}>
          <Icon.sms width="28" height="28" />
          <div>
            <b>{unread == null ? 'SMS service not detected' : unread ? `${unread} unread message${unread > 1 ? 's' : ''}` : 'All caught up'}</b>
            <span class="muted">{unread == null ? 'Install backend/sms-api to enable' : 'Tap to view inbox'}</span>
          </div>
          {unread > 0 && <span class="badge pop">{unread}</span>}
        </button>
      </Card>
    </div>
  );
}
