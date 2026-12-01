import { api, toList } from '../api.js';
import { usePoll, rsrpBars, rsrpLabel } from '../lib.js';
import { Card, Rows, Bars } from '../components.jsx';

export default function Mobile() {
  const net = usePoll(api.network);
  const sim = usePoll(api.sim, 30000);
  const apn = usePoll(api.apnList, 0);
  const n = net.data || {};
  const s = sim.data || {};
  const apns = toList(apn.data?.apn_list || apn.data?.list || apn.data?.apns);

  return (
    <div class="grid">
      <Card kicker="Radio" title="Signal" action={<Bars n={rsrpBars(n.rsrp)} />}>
        <Rows rows={[
          ['Quality', net.data && rsrpLabel(rsrpBars(n.rsrp))],
          ['RSRP', n.rsrp && `${n.rsrp} dBm`],
          ['RSRQ', n.rsrq && `${n.rsrq} dB`],
          ['RSSI', n.rssi && `${n.rssi} dBm`],
          ['SINR', n.sinr && `${n.sinr} dB`],
          ['Band', n.band && `B${n.band}`],
        ]} />
      </Card>
      <Card kicker="Network" title={n.operator || '…'}>
        <Rows rows={[
          ['Type', n.rat],
          ['MCC / MNC', net.data && `${n.mcc} / ${n.mnc}`],
          ['Data', net.data && (n.data_status === '1' ? 'Connected' : 'Disconnected')],
          ['WAN IP', n.wan_ip && <span class="mono">{n.wan_ip}</span>],
        ]} />
      </Card>
      <Card kicker="SIM" title={s.status || '…'}>
        <Rows rows={[
          ['Operator', s.operator],
          ['Slot', s.sim_slot],
          ['ICCID', s.iccid && <span class="mono">{s.iccid}</span>],
          ['IMSI', s.imsi && <span class="mono">{s.imsi}</span>],
        ]} />
      </Card>
      <Card kicker="Access point names" title="APN">
        {apn.error && <p class="muted">{apn.error.message}</p>}
        {!apns.length && !apn.error && <p class="muted">No APN profiles returned.</p>}
        <ul class="apns">
          {apns.map((a, i) => (
            <li key={i} class={a.selected == 1 ? 'sel' : ''}>
              <b>{a.name || a.profile_name || `Profile ${i + 1}`}</b>
              <span class="mono muted">{a.apn}</span>
              {a.selected == 1 && <span class="badge">active</span>}
            </li>
          ))}
        </ul>
        <p class="hint">APN add/edit/delete stays on the stock UI flow until the payloads are verified from the backup.</p>
      </Card>
    </div>
  );
}
