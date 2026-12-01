#!/usr/bin/env bash
# Install the built MyFirea UI (dist/) onto the MiFi.
# Refuses to run without a verified backup of THIS device.
#
#   npm run build && scripts/backup-device.sh && scripts/install.sh
#
# Strategy:
#   - webroot writable  -> move stock to <webroot>.stock, put MyFirea in place (atomic rename)
#   - webroot read-only -> copy MyFirea to /data/myfirea/www and bind-mount over the webroot
#                          (not persistent across reboot unless PERSIST=1)
source "$(dirname "$0")/lib.sh"
require_device

DIST="${DIST:-dist}"
[ -f "$DIST/index.html" ] || die "$DIST/index.html missing — run 'npm run build' first"

BK="$(cat backups/LATEST 2>/dev/null || true)"
[ -n "$BK" ] && [ -f "$BK/webroot.tar" ] || die "No backup found. Run scripts/backup-device.sh first."
grep -q "serial=$SERIAL" "$BK/device-info.txt" || die "Latest backup ($BK) is for a different device."
( cd "$BK" && sha256sum -c --quiet SHA256SUMS ) || die "Backup checksum mismatch — re-run backup."
log "Using backup $BK"

WEBROOT="$(grep '^webroot=' "$BK/device-info.txt" | cut -d= -f2)"
STAGE=/tmp/myfirea-stage
NEED_KB=$(( $(du -sk "$DIST" | cut -f1) + 64 ))

log "Staging $DIST -> $STAGE"
dsh "rm -rf $STAGE && mkdir -p $STAGE"
tar -C "$DIST" -cf - . | "$ADB" exec-in "tar -C $STAGE -xf -" 2>/dev/null \
  || { "$ADB" push "$DIST/." "$STAGE/" >/dev/null; }
dsh "[ -f $STAGE/index.html ]" || die "staging failed"

if is_writable "$(dirname "$WEBROOT")"; then
  log "Webroot is writable — swapping in place"
  dsh "[ -d '$WEBROOT.stock' ] || cp -a '$WEBROOT' '$WEBROOT.stock'"
  # SMS backend CGI (optional) goes next to the UI; wiring into the HTTP server is device-specific.
  dsh "rm -rf '$WEBROOT.new' && cp -a $STAGE '$WEBROOT.new' && rm -rf '$WEBROOT' && mv '$WEBROOT.new' '$WEBROOT'"
  echo "mode=swap" > "$BK/INSTALLED"
else
  log "Webroot is read-only — using bind mount from /data/myfirea/www"
  avail=$(dsh "df -k /data | awk 'NR==2{print \$4}'" | tr -d '[:space:]')
  [ "${avail:-0}" -gt "$NEED_KB" ] || die "Not enough space on /data (${avail}KB < ${NEED_KB}KB)"
  dsh "mkdir -p /data/myfirea && rm -rf /data/myfirea/www && cp -a $STAGE /data/myfirea/www"
  dsh "mount -o bind /data/myfirea/www '$WEBROOT'"
  echo "mode=bind" > "$BK/INSTALLED"
  if [ "${PERSIST:-0}" = "1" ]; then
    warn "PERSIST=1: add 'mount -o bind /data/myfirea/www $WEBROOT' to the device boot script manually after inspecting it (see docs/INSTALL.md). Not automated on purpose."
  fi
fi
dsh "rm -rf $STAGE"

log "Verifying over HTTP…"
if dsh "wget -qO- http://127.0.0.1/ 2>/dev/null | grep -q 'MyFirea'"; then
  log "Installed. Open http://192.168.100.1/ (hard-refresh). Roll back any time: scripts/rollback.sh"
else
  warn "Could not confirm via HTTP from the device. Check http://192.168.100.1/ in your browser; if broken run scripts/rollback.sh"
fi
