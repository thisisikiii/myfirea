import { LOGIN, SMS } from './config.js';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

const MOCK = import.meta.env.VITE_MOCK === '1';
let mockImpl = null;

async function request(path, { method = 'GET', body, timeout = 8000 } = {}) {
  if (MOCK) {
    mockImpl ||= (await import('./mock.js')).default;
    return mockImpl(path, method, body);
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin', // reuse the stock session cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new ApiError(e.name === 'AbortError' ? 'Device did not respond' : 'Device unreachable', 0);
  } finally {
    clearTimeout(t);
  }
  if (res.status === 401 || res.status === 403) {
    onUnauthorized();
    throw new ApiError('Session expired', res.status);
  }
  if (!res.ok) throw new ApiError(`${method} ${path} → HTTP ${res.status}`, res.status);
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(`Invalid JSON from ${path}`, res.status);
  }
}

const get = (p) => request(p);
const post = (p, body) => request(p, { method: 'POST', body });
const flag = (v) => (v ? 1 : 0);

export const api = {
  // device
  device: () => get('/api/device/info'),
  battery: () => get('/api/battery/info'),
  uptime: () => get('/api/device/uptime'),
  reboot: () => post('/api/reboot'),
  reset: () => post('/api/reset'),
  // mobile network
  network: () => get('/api/network/info'),
  sim: () => get('/api/sim/info'),
  dataGet: () => get('/api/data/toggle/get'),
  dataSet: (on) => post('/api/data/toggle/set', { data_enable: flag(on) }),
  apnList: () => get('/api/apn/list'),
  apnSelect: (body) => post('/api/apn/select', body),
  traffic: () => get('/api/traffic/usage'),
  trafficSettings: () => get('/api/traffic/settings/get'),
  // wifi
  wifi: () => get('/api/wifi/info'),
  wifiSet: (body) => post('/api/wifi/set', body),
  wifiToggleGet: () => get('/api/wifi/toggle/get'),
  wifiToggleSet: (on) => post('/api/wifi/toggle/set', { wifi_enable: flag(on) }),
  clients: () => get('/api/network/devices'),
  dhcp: () => get('/api/dhcp/get'),
  // usb
  usbGet: () => get('/api/usb/toggle/get'),
  usbSet: (on) => post('/api/usb/toggle/set', { usb_enable: flag(on) }),
  // auth
  login: (u, p) => post(LOGIN.path, LOGIN.body(u, p)),
  logout: () => post(LOGIN.logoutPath),
  // sms (requires backend/sms-api on the device)
  smsList: () => get(SMS.list),
  smsRead: (ids) => post(SMS.markRead, { ids }),
  smsDelete: (ids) => post(SMS.remove, { ids }),
};

// /api/network/devices returns { devices: { "0": {...}, "1": {...} }, count }
export const toList = (obj) => (Array.isArray(obj) ? obj : Object.values(obj || {}));
