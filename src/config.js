// Central place for anything that is device-specific or not yet verified.

export const POLL_MS = 5000;

// Login flow of the stock WEBUI.2.0.1.
// VERIFY against js/modules/auth.js in the backup zip
// (qc03-webui-backup-WEBUI.2.0.1-2026-12-01.zip) before installing on the device.
// Only the path and body builder should need changing.
export const LOGIN = {
  path: '/api/login',
  logoutPath: '/api/logout',
  body: (username, password) => ({ username, password }),
};

// SMS endpoints. These do NOT exist on stock firmware MIFI.V2.2.3; they are
// provided by backend/sms-api (see docs/SMS_API.md) once installed via ADB.
export const SMS = {
  list: '/api/sms/list',
  markRead: '/api/sms/read',
  remove: '/api/sms/delete',
};
