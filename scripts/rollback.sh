#!/usr/bin/env bash
# Restore the stock WebUI from the backup taken by backup-device.sh.
#   scripts/rollback.sh                 # uses backups/LATEST
#   scripts/rollback.sh backups/<dir>   # explicit backup
# Does NOT touch flash partitions. MTD images in the backup are for manual
# recovery only (flashing them blindly can brick the device).
source "$(dirname "$0")/lib.sh"
require_device

BK="${1:-$(cat backups/LATEST 2>/dev/null || true)}"
[ -f "$BK/webroot.tar" ] || die "No backup at '$BK'"
grep -q "serial=$SERIAL" "$BK/device-info.txt" || die "Backup $BK belongs to another device"
( cd "$BK" && sha256sum -c --quiet SHA256SUMS ) || die "Backup checksum mismatch"
WEBROOT="$(grep '^webroot=' "$BK/device-info.txt" | cut -d= -f2)"
MODE="$(cut -d= -f2 "$BK/INSTALLED" 2>/dev/null || echo unknown)"
log "Rolling back $WEBROOT (install mode: $MODE)"

if [ "$MODE" = "bind" ] || dsh "mount | grep -q ' $WEBROOT '" >/dev/null 2>&1; then
  dsh "umount '$WEBROOT' 2>/dev/null || umount -l '$WEBROOT'"
  log "Bind mount removed — stock UI is active again (it was never modified)."
else
  if dsh "[ -d '$WEBROOT.stock' ]" >/dev/null 2>&1; then
    dsh "rm -rf '$WEBROOT' && mv '$WEBROOT.stock' '$WEBROOT'"
    log "Restored from on-device copy $WEBROOT.stock"
  else
    log "On-device copy missing — restoring from $BK/webroot.tar"
    dsh "rm -rf '$WEBROOT.rb' && mkdir -p '$WEBROOT.rb'"
    "$ADB" exec-in "tar -C '$WEBROOT.rb' -xf -" < "$BK/webroot.tar"
    dsh "rm -rf '$WEBROOT' && mv '$WEBROOT.rb/$(basename "$WEBROOT")' '$WEBROOT' && rm -rf '$WEBROOT.rb'"
  fi
fi
rm -f "$BK/INSTALLED"
dsh "wget -qO- http://127.0.0.1/ 2>/dev/null | grep -q gen1-subnav" && log "Stock UI verified." || warn "Verify manually at http://192.168.100.1/"
