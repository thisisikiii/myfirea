# MyFirea: custom WebUI for the QC03 MiFi

A Preact + Vite rebuild of the stock `WEBUI.2.0.1` dashboard for the QC03 4G MiFi
(firmware `MIFI.V2.2.3`). It adds an **SMS inbox**. The design follows
[designspells.com](https://designspells.com): a warm paper-white base, text-first cards and small
micro-interactions (spring toggles, staggered signal bars, popping badges).

| | Stock UI | MyFirea |
|---|---|---|
| Size on flash | ~620 KB (61 files, 157 KB icon font) | **~52 KB** (3 files) |
| Pages | Home, Mobile, Wi-Fi, System | Home, Mobile, Wi-Fi, **SMS**, System |
| Mobile layout | sidebar | bottom tab bar, safe-area aware |

## Quick start

```bash
npm ci
npm run dev:mock      # offline, in-browser mock backend
npm run dev:device    # proxies /api to http://192.168.100.1 (you must be on the MiFi Wi-Fi)
npm run build         # -> dist/  (what gets installed on the device)
```

## Install on the device (needs root ADB, see docs/ADB_ACCESS.md)

```bash
npm run build
scripts/backup-device.sh   # REQUIRED: webroot tar + raw MTD dumps + checksums -> backups/
scripts/install.sh         # refuses to run without a verified backup of this device
scripts/rollback.sh        # restores the stock UI at any time
```

`install.sh` swaps the webroot atomically if it's writable. If the webroot is read-only,
it bind-mounts `/data/myfirea/www` over it, and a reboot then brings back the stock UI by itself.

## SMS

Stock firmware has **no SMS API**: every `/api/sms/*` path returns 404. The SMS page detects
this and shows a "not installed" state. `backend/sms-api/sms-api.cgi` reads the modem over AT
commands. See [docs/SMS_API.md](docs/SMS_API.md) for the contract and for wiring it into the
device's HTTP server.

## Before installing, verify these against the backup

- `src/config.js → LOGIN`: login path and body. Check them in `js/modules/auth.js` from the stock backup.
- `backend/sms-api/sms-api.cgi → AT_PORT` and the session-cookie check.

## Backups

- `backups/` holds device backups made by the script. It's git-ignored, so keep it off public repos.
- `stock-webui/` is for the browser-made zip of the stock frontend
  (`qc03-webui-backup-WEBUI.2.0.1-2026-12-01.zip`). Commit it only if the repo is private.

## CI / deploy

`.github/workflows/ci.yml` builds on every push, attaches `myfirea-dist.zip` to tagged releases,
and deploys the **mock demo** to GitHub Pages.
