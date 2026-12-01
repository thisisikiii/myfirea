import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { api, setUnauthorizedHandler } from './api.js';
import { usePoll, rsrpBars, toast } from './lib.js';
import { Bars, Icon, Toaster } from './components.jsx';
import Home from './pages/Home.jsx';
import Mobile from './pages/Mobile.jsx';
import Wifi from './pages/Wifi.jsx';
import Sms from './pages/Sms.jsx';
import System from './pages/System.jsx';
import Login from './pages/Login.jsx';
import './styles.css';

const ROUTES = {
  home: { label: 'Home', icon: Icon.home, C: Home },
  mobile: { label: 'Mobile', icon: Icon.signal, C: Mobile },
  wifi: { label: 'Wi-Fi', icon: Icon.wifi, C: Wifi },
  sms: { label: 'SMS', icon: Icon.sms, C: Sms },
  system: { label: 'System', icon: Icon.gear, C: System },
};
const routeFromHash = () => (location.hash.slice(2) in ROUTES ? location.hash.slice(2) : 'home');

function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [authed, setAuthed] = useState(true);
  const [unread, setUnread] = useState(undefined); // undefined=loading, null=no SMS API

  useEffect(() => {
    setUnauthorizedHandler(() => setAuthed(false));
    const h = () => setRoute(routeFromHash());
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);

  // Global status: battery + signal for the top bar, unread SMS for the badge.
  const net = usePoll(api.network, 10000, [authed]);
  const bat = usePoll(api.battery, 30000, [authed]);
  usePoll(async () => {
    try { const r = await api.smsList(); setUnread(r.unread ?? 0); }
    catch (e) { if (e.status === 404) setUnread(null); }
  }, 20000, [authed]);

  const go = (r) => { location.hash = `#/${r}`; };
  const logout = async () => { try { await api.logout(); } catch {} setAuthed(false); toast('Signed out'); };

  if (!authed) return <><Login onDone={() => setAuthed(true)} /><Toaster /></>;

  const Page = ROUTES[route].C;
  const cap = Number(bat.data?.capacity);
  return (
    <div class="shell">
      <aside class="nav">
        <div class="brand"><span class="logo">MyFirea</span><span class="muted sm">QC03</span></div>
        <nav>
          {Object.entries(ROUTES).map(([k, r]) => (
            <a key={k} href={`#/${k}`} class={route === k ? 'active' : ''} aria-current={route === k ? 'page' : undefined}>
              <r.icon /><span>{r.label}</span>
              {k === 'sms' && unread > 0 && <span class="badge pop">{unread}</span>}
            </a>
          ))}
        </nav>
        <button class="nav-out" onClick={logout}><Icon.logout /><span>Sign out</span></button>
      </aside>

      <main>
        <header class="top">
          <h1>{ROUTES[route].label}</h1>
          <div class="status">
            <span class="pill"><Bars n={rsrpBars(net.data?.rsrp)} size="sm" /> {net.data?.rat || '—'}</span>
            <span class={`pill ${cap < 20 ? 'bad' : ''}`}><Icon.battery /> {cap ? `${cap}%` : '—'}</span>
          </div>
        </header>
        {net.error && net.error.status === 0 && <div class="banner">Can't reach the MiFi — retrying…</div>}
        <div class="page" key={route}>
          <Page go={go} unread={unread} onUnread={setUnread} />
        </div>
      </main>
      <Toaster />
    </div>
  );
}

render(<App />, document.getElementById('app'));
