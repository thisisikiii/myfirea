// Central place for anything that is device-specific or not yet verified.

export const POLL_MS = 5000;

// Login flow of the stock WEBUI.2.0.1 (verified from js/modules/auth.js via REA, 2026-12-01).
// verify returns a bare integer as text: -1 = wrong credentials, any other value = ok.
// There is no HTTP session: the stock UI sets no cookie/token and gates access only with
// sessionStorage client-side, so /api/* is open at the transport. logout clears client state.
export const LOGIN = {
  path: '/api/login/credentials/verify',
  logoutPath: '/api/logout',
  body: (username, password) => ({ username, password }),
  ok: (r) => Number(r) !== -1, // r is the parsed integer response
};

// SMS endpoints. These do NOT exist on stock firmware MIFI.V2.2.3; they are
// provided by backend/sms-api (see docs/SMS_API.md) once installed via ADB.
export const SMS = {
  list: '/api/sms/list',
  markRead: '/api/sms/read',
  remove: '/api/sms/delete',
};
