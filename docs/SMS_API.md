# SMS API contract

Same origin as the stock API and the same session cookie. All bodies are JSON.

## `GET /api/sms/list`
```json
{
  "total": 2,
  "unread": 1,
  "messages": [
    { "id": 3, "from": "+6281234567890", "time": "26/12/01,10:20:33+28", "text": "Kode OTP 482913.", "read": 0 }
  ]
}
```
- `id` is the modem storage index (used by read/delete).
- `time` is the modem format `yy/MM/dd,hh:mm:ss±zz` (zz is in quarter-hours) or ISO-8601. The UI accepts both.

## `POST /api/sms/read`: `{"ids":[3]}` → `{"result":0}`
## `POST /api/sms/delete`: `{"ids":[3]}` → `{"result":0,"deleted":1}`

Errors: `401` (no session), `404` (not installed: the UI shows the install hint), `503` (modem busy or timeout).

## Reference backend: `backend/sms-api/sms-api.cgi`

BusyBox `sh` + `awk`, no extra binaries. It uses `AT+CMGF=1`, `AT+CMGL="ALL"`, `AT+CMGR` and `AT+CMGD`,
and holds a lock so concurrent requests can't interleave on the AT port.

### Wiring it in (needs ADB; finish once you have a shell)
1. `ls /dev/smd* /dev/ttyUSB* /dev/at*`. Find the AT port: `echo -e 'AT\r' > /dev/smdX; cat /dev/smdX` should answer `OK`.
2. Find the HTTP server in `backups/<dir>/device-info.txt` (the `ps` section).
   - **lighttpd / mini_httpd / uhttpd / boa**: add a CGI alias so `/api/sms/` runs the script.
   - **Vendor binary that owns all of `/api/*`** (likely on this device): run the CGI under
     `busybox httpd -p 127.0.0.1:8081`. Then either add a proxy rule if the server supports one,
     or serve MyFirea from a second port. We'll decide after looking at the server.
3. Copy the script to `/data/myfirea/cgi-bin/`, set `MYFIREA_AT_PORT`, and test with `curl http://192.168.100.1/api/sms/list`.

Known v1 limits: UCS2 (emoji or non-Latin text) and multipart SMS are not decoded yet.
