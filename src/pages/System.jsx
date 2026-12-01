import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { usePoll, fmtUptime, toast } from '../lib.js';
import { Card, Rows, Meter, Confirm, Icon } from '../components.jsx';

export default function System() {
  const dev = usePoll(api.device, 0);
  const bat = usePoll(api.battery, 15000);
  const up = usePoll(api.uptime, 10000);
  const [ask, setAsk] = useState(null);
  const d = dev.data || {};
  const b = bat.data || {};

  const run = async () => {
    const what = ask; setAsk(null);
    try { await (what === 'reboot' ? api.reboot() : api.reset()); toast(what === 'reboot' ? 'Rebooting… reconnect in ~60 s' : 'Factory reset started'); }
    catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <div class="grid">
      <Card kicker="Device" title={d.model || '…'}>
        <Rows rows={[
          ['Firmware', d.firmware_version],
          ['WebUI', d.webui_version],
          ['IMEI', d.imei && <span class="mono">{d.imei}</span>],
          ['Serial', d.serialno && <span class="mono">{d.serialno}</span>],
          ['MAC', d.mac && <span class="mono">{d.mac}</span>],
          ['Uptime', up.data && fmtUptime(up.data.uptime)],
        ]} />
      </Card>
      <Card kicker="Power" title={b.capacity ? `${b.capacity}%` : '…'} action={<Icon.battery />}>
        <Meter value={Number(b.capacity) || 0} tone={Number(b.capacity) < 20 ? 'bad' : 'good'} />
        <Rows rows={[
          ['Status', b.status],
          ['Health', b.health],
          ['Voltage', b.voltage && `${(Number(b.voltage) / 1000).toFixed(2)} V`],
        ]} />
      </Card>
      <Card kicker="Danger zone" title="Maintenance">
        <div class="row-a">
          <button class="btn ghost" onClick={() => setAsk('reboot')}><Icon.power /> Reboot</button>
          <button class="btn danger" onClick={() => setAsk('reset')}>Factory reset</button>
        </div>
        <p class="hint">Firmware upgrade is intentionally not exposed here — a bad image can brick the device. Use the stock UI or ADB.</p>
      </Card>
      <Confirm open={!!ask} danger={ask === 'reset'}
        title={ask === 'reboot' ? 'Reboot the MiFi?' : 'Factory reset?'}
        body={ask === 'reboot' ? 'All clients disconnect for about a minute.' : 'Wi-Fi name, password, APN and admin login return to defaults. This cannot be undone.'}
        okLabel={ask === 'reboot' ? 'Reboot' : 'Reset everything'} onCancel={() => setAsk(null)} onOk={run} />
    </div>
  );
}
