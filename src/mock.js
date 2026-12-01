// In-browser mock of the QC03 API (shapes captured from MIFI.V2.2.3), used by
// `npm run dev:mock` and the GitHub Pages demo. Values are fictitious.
const state = {
  data: 1, wifi: 1, usb: 0,
  rx: 48_000_000, tx: 14_000_000,
  start: Date.now() - 3_550_000,
  sms: [
    { id: 4, from: 'XL', time: iso(-6), text: 'Kuota 50GB Anda aktif hingga 31-12-2026. Cek sisa kuota: *808#', read: 0 },
    { id: 3, from: '+6281234567890', time: iso(-90), text: 'Kode OTP Anda 482913. Jangan berikan kode ini kepada siapapun.', read: 0 },
    { id: 2, from: 'XL', time: iso(-60 * 26), text: 'Selamat! Anda mendapat bonus 2GB untuk aplikasi pilihan.', read: 1 },
    { id: 1, from: '+6289876543210', time: iso(-60 * 50), text: 'Paket sudah sampai di kantor ya, nanti sore saya ambil.', read: 1 },
  ],
};
function iso(minAgo) { return new Date(Date.now() + minAgo * 60_000).toISOString(); }

const s = (n) => String(n);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function mock(path, method, body) {
  await delay(120 + Math.random() * 180);
  const sig = -90 - Math.round(Math.random() * 12);
  state.rx += Math.round(Math.random() * 400_000);
  state.tx += Math.round(Math.random() * 90_000);
  switch (path) {
    case '/api/device/info': return { model: 'QC03', imei: '860000000000000', serialno: 'demo0001', mac: 'A0:56:F9:00:00:01', auth: '1', firmware_version: 'MIFI.V2.2.3', hw_version: '--', webui_version: 'MYFIREA.1.0.0' };
    case '/api/battery/info': return { capacity: '86', status: 'Discharging', health: 'Good', enable: '1', voltage: '4012' };
    case '/api/device/uptime': return { uptime: Math.round((Date.now() - state.start) / 1000) };
    case '/api/network/info': return { ps_status: '1', rat: 'LTE', mcc: '510', mnc: '11', rsrp: s(sig), rsrq: '-11', rssi: s(sig + 22), sinr: '6', band: '1', data_enable: s(state.data), data_status: s(state.data), operator: 'XL Axiata', signal: sig > -95 ? 3 : 2, wan_ip: '10.120.33.7' };
    case '/api/sim/info': return { status: 'READY', iccid: '8962110000000000000', imsi: '510110000000000', mcc: '510', mnc: '11', sim_slot: '1', operator: 'XL Axiata', operator_enc: '', short_eons: 'XL' };
    case '/api/data/toggle/get': return { data_enable: state.data };
    case '/api/data/toggle/set': state.data = body.data_enable; return { result: 0 };
    case '/api/wifi/toggle/get': return { wifi_enable: state.wifi };
    case '/api/wifi/toggle/set': state.wifi = body.wifi_enable; return { result: 0 };
    case '/api/usb/toggle/get': return { usb_enable: state.usb };
    case '/api/usb/toggle/set': state.usb = body.usb_enable; return { result: 0 };
    case '/api/wifi/info': return { ssid: 'myfirea-demo', password: 'demo-pass', status: state.wifi, channel: 6, network_mode: 4, psk_type: 2, connected_num: 2, max_sta_num: 10, band_width: 1, country_code: 'ID', tcp_nat_timer: 300, udp_nat_timer: 60, isolation: 0, power: 100, ssid_broadcast: 1 };
    case '/api/network/devices': return { devices: { 0: { name: 'laptop', ip: '192.168.100.166', mac: 'B4:8C:9D:00:00:01' }, 1: { name: 'phone', ip: '192.168.100.120', mac: '3C:22:FB:00:00:02' } }, count: 2 };
    case '/api/traffic/usage': return { tx_bytes: s(state.tx), rx_bytes: s(state.rx), connected_time: s(Math.round((Date.now() - state.start) / 1000)) };
    case '/api/traffic/settings/get': return { enable: 1, bill_date: 1, total_limit_usage: 50 };
    case '/api/apn/list': return { apn_list: [{ id: 0, name: 'XL', apn: 'internet', selected: 1 }] };
    case '/api/sms/list': return { total: state.sms.length, unread: state.sms.filter((m) => !m.read).length, messages: state.sms };
    case '/api/sms/read': state.sms.forEach((m) => body.ids.includes(m.id) && (m.read = 1)); return { result: 0 };
    case '/api/sms/delete': state.sms = state.sms.filter((m) => !body.ids.includes(m.id)); return { result: 0 };
    case '/api/login/credentials/verify': return 0; // -1 = wrong; any other value = ok
    case '/api/logout': case '/api/reboot': case '/api/reset': case '/api/wifi/set': return { result: 0 };
    default: { const e = new Error('Not found'); e.status = 404; throw e; }
  }
}
