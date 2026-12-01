#!/bin/sh
# MyFirea SMS API — reference CGI for the QC03 (BusyBox sh). Reads SMS from the
# LTE modem with AT commands and returns JSON matching docs/SMS_API.md.
#
#   GET  /api/sms/list            -> {"total":N,"unread":N,"messages":[...]}
#   POST /api/sms/read   {"ids":[1,2]}
#   POST /api/sms/delete {"ids":[1,2]}
#
# Device-specific values (confirm with `ls /dev` and docs/ADB_ACCESS.md):
AT_PORT="${MYFIREA_AT_PORT:-/dev/smd8}"   # Qualcomm MDM: often /dev/smd8, /dev/smd11 or /dev/ttyUSB2
AT_TIMEOUT="${MYFIREA_AT_TIMEOUT:-3}"
LOCK=/tmp/myfirea-at.lock
LOG=/tmp/myfirea-sms.log
# Limitation (v1): text mode + GSM charset. UCS2 (emoji / non-Latin) and
# multipart concatenation are not decoded yet; parts arrive as separate messages.

log() { echo "$(date '+%F %T') $*" >> "$LOG"; }

reply() { # status json
  printf 'Status: %s\r\nContent-Type: application/json\r\nCache-Control: no-store\r\n\r\n%s' "$1" "$2"
  exit 0
}

# Same-session check: only answer requests that carry the stock UI's session cookie.
# VERIFY the cookie name against the backup (js/core/api.js) and tighten this.
[ -n "$HTTP_COOKIE" ] || reply "401 Unauthorized" '{"error":"unauthorized"}'


# Send one AT command, print the raw response until OK/ERROR or timeout.
# A flock-style mkdir lock prevents two requests interleaving on the port.
at() {
  i=0; while ! mkdir "$LOCK" 2>/dev/null; do i=$((i+1)); [ $i -gt 30 ] && { log "lock timeout"; return 1; }; sleep 0.1; done
  trap 'rmdir "$LOCK" 2>/dev/null' EXIT
  exec 3<>"$AT_PORT" || { rmdir "$LOCK"; log "cannot open $AT_PORT"; return 1; }
  printf '%s\r' "$1" >&3
  timeout "$AT_TIMEOUT" sh -c 'while IFS= read -r l <&3; do l=$(printf %s "$l" | tr -d "\r"); echo "$l"; case "$l" in OK|ERROR|+CMS\ ERROR*|+CME\ ERROR*) break;; esac; done' 3<&3
  exec 3>&-
  rmdir "$LOCK" 2>/dev/null; trap - EXIT
}

ids_from_body() { # reads JSON body, prints validated integer ids one per line
  body=$(head -c "${CONTENT_LENGTH:-0}")
  printf '%s' "$body" | sed -n 's/.*"ids"[[:space:]]*:[[:space:]]*\[\([0-9,[:space:]]*\)\].*/\1/p' | tr ',' '\n' | tr -d ' ' | grep -E '^[0-9]{1,3}$'
}

route="${PATH_INFO:-${REQUEST_URI%%\?*}}"
case "$REQUEST_METHOD $route" in
  "GET "*/sms/list)
    at 'AT+CMGF=1' >/dev/null && at 'AT+CSCS="GSM"' >/dev/null || reply "503 Service Unavailable" '{"error":"modem busy"}'
    # CMGL with "ALL" marks unread as read on many modems; read state is preserved
    # here by reporting what the modem said *before* this listing.
    raw=$(at 'AT+CMGL="ALL"') || reply "503 Service Unavailable" '{"error":"modem timeout"}'
    printf '%s\n' "$raw" | awk -v q='"' '
      function esc(s){ gsub(/\\/,"\\\\",s); gsub(q,"\\" q,s); return s }
      /^\+CMGL:/ {
        if (id!="") emit()
        line=substr($0,8); n=split(line,f,",")
        id=f[1]+0; st=f[2]; from=f[3]; gsub(q,"",st); gsub(q,"",from)
        ts=f[5] "," f[6]; gsub(q,"",ts); text=""; next
      }
      /^OK$/ { if (id!="") emit(); next }
      id!="" { text = (text=="" ? $0 : text "\001" $0) }
      function emit(){ sub(/\001+$/,"",text); text=esc(text); gsub(/\001/,"\\n",text); out = out (cnt++ ? "," : "") "{\"id\":" id ",\"from\":\"" esc(from) "\",\"time\":\"" esc(ts) "\",\"text\":\"" text "\",\"read\":" (st ~ /UNREAD/ ? 0 : 1) "}"; if (st ~ /UNREAD/) un++; id="" }
      END { printf "{\"total\":%d,\"unread\":%d,\"messages\":[%s]}", cnt, un, out }
    ' > /tmp/myfirea-sms.json
    reply "200 OK" "$(cat /tmp/myfirea-sms.json)"
    ;;
  "POST "*/sms/read)
    # Text-mode modems mark messages read when listed/read; AT+CMGR does it explicitly.
    for id in $(ids_from_body); do at "AT+CMGR=$id" >/dev/null || log "read $id failed"; done
    reply "200 OK" '{"result":0}'
    ;;
  "POST "*/sms/delete)
    ok=0; for id in $(ids_from_body); do at "AT+CMGD=$id" | grep -q '^OK$' && ok=$((ok+1)) || log "delete $id failed"; done
    reply "200 OK" "{\"result\":0,\"deleted\":$ok}"
    ;;
  *) reply "404 Not Found" '{"error":"not found"}' ;;
esac
