#!/usr/bin/env bash
# Full backup of the MiFi BEFORE installing anything:
#   1. tarball of the stock WebUI webroot (what install.sh replaces)
#   2. raw dump of every MTD flash partition (last-resort rollback / unbrick)
#   3. device info + checksums
# Usage: scripts/backup-device.sh [out_dir]
source "$(dirname "$0")/lib.sh"
require_device

STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="${1:-backups}/${SERIAL}-${STAMP}"
mkdir -p "$OUT/mtd"
log "Backing up device $SERIAL to $OUT"

WEBROOT="$(find_webroot)"
log "Webroot: $WEBROOT"
{
  echo "serial=$SERIAL"; echo "webroot=$WEBROOT"; echo "taken=$STAMP"
  dsh 'cat /proc/version'; echo
  dsh 'cat /proc/mtd 2>/dev/null || true'; echo
  dsh 'mount'; echo
  dsh 'df -h 2>/dev/null || df'
  dsh 'ps 2>/dev/null | grep -iE "http|lighttpd|goahead|boa|uhttpd|nginx|mini" | grep -v grep || true'
} > "$OUT/device-info.txt"

# 1. webroot — streamed through adb exec-out so binary data isn't mangled.
log "Archiving webroot…"
"$ADB" exec-out "tar -C '$(dirname "$WEBROOT")' -cf - '$(basename "$WEBROOT")'" > "$OUT/webroot.tar"
tar -tf "$OUT/webroot.tar" >/dev/null || die "webroot.tar is corrupt"
[ "$(tar -tf "$OUT/webroot.tar" | wc -l)" -gt 10 ] || die "webroot.tar has too few files — aborting"

# 2. MTD partitions (skip with NO_MTD=1). Read-only; never writes to flash.
if [ "${NO_MTD:-0}" != "1" ]; then
  for dev in $(dsh "awk -F: '/^mtd[0-9]+/{print \$1}' /proc/mtd 2>/dev/null" || true); do
    log "Dumping /dev/$dev…"
    "$ADB" exec-out "cat /dev/${dev}ro 2>/dev/null || cat /dev/$dev" > "$OUT/mtd/$dev.bin" || warn "could not read $dev"
  done
fi

( cd "$OUT" && find . -type f ! -name SHA256SUMS -exec sha256sum {} + > SHA256SUMS )
echo "$OUT" > "${1:-backups}/LATEST"
log "Backup complete: $OUT ($(du -sh "$OUT" | cut -f1))"
log "Keep this folder somewhere safe. rollback.sh restores from it."
