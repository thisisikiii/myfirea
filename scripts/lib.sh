#!/usr/bin/env bash
# Shared helpers for backup/install/rollback. Runs on YOUR PC, talks to the MiFi over ADB.
set -Eeuo pipefail

log()  { printf '\033[1;34m[myfirea]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[warn]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[fail]\033[0m %s\n' "$*" >&2; exit 1; }
trap 'die "line $LINENO: $BASH_COMMAND"' ERR

ADB="${ADB:-adb}"
command -v "$ADB" >/dev/null || die "adb not found. Install Android platform-tools."

# Run a command on the device; fail loudly on non-zero exit (adb shell hides it otherwise).
dsh() {
  local out rc
  out="$("$ADB" shell "$* ; echo __RC=\$?" | tr -d '\r')"
  rc="${out##*__RC=}"; out="${out%__RC=*}"
  printf '%s' "$out"
  [ "$rc" = "0" ] || return "$rc"
}

require_device() {
  "$ADB" get-state >/dev/null 2>&1 || die "No ADB device. Plug in USB and enable ADB (see docs/ADB_ACCESS.md)."
  [ "$(dsh 'id -u' | tr -d '[:space:]')" = "0" ] || die "ADB shell is not root; install/backup need root."
  SERIAL="$(dsh 'getprop ro.serialno 2>/dev/null || cat /proc/sys/kernel/hostname' | tr -d '[:space:]')"
  [ -n "$SERIAL" ] || SERIAL="unknown"
}

# The stock UI's index.html loads gen1-subnav-bootstrap.js — use that to find the webroot.
find_webroot() {
  if [ -n "${WEBROOT:-}" ]; then echo "$WEBROOT"; return; fi
  local hit
  hit="$(dsh "grep -rl --include=index.html 'gen1-subnav-bootstrap\|MyFirea · QC03' / 2>/dev/null | grep -v '^/proc' | head -n1" || true)"
  [ -n "$hit" ] || die "Could not locate the WebUI webroot. Re-run with WEBROOT=/path/to/www"
  dirname "$hit"
}

is_writable() { dsh "touch '$1/.myfirea_w' 2>/dev/null && rm -f '$1/.myfirea_w'" >/dev/null 2>&1; }
