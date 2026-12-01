# Getting ADB on the QC03

The QC03 is a Qualcomm-based 4G MiFi. Units in this family usually expose ADB over USB once it's
switched on. Try these in order, from the least to the most invasive:

1. **Plug it in by USB and check**: `adb devices`. Some firmware ships with ADB already on.
2. **Hidden web switch.** Many of these firmwares accept a USB-mode change through a vendor
   endpoint or a "debug" page. Look in the stock backup (`stock-webui/…zip`) for `usb`, `adb`, `debug`
   or `factory` strings: `unzip -p stock-webui/*.zip | grep -oiE '/api/[a-z/_]*(usb|adb|debug|factory)[a-z/_]*'`.
   Only call an endpoint whose purpose you've confirmed from the source.
3. **USB mode-switch AT command** (on Qualcomm, usually `AT+QCFG="usbcfg"` or a vendor `AT+ADB=1`). This needs
   a serial/diag port on the PC. It's model-specific, so check a forum thread for **this exact model and firmware** first.

Avoid flashing modified firmware through `/api/file/upgrade`. It's the most common way these devices get bricked.

Once `adb shell id` returns `uid=0`, run `scripts/backup-device.sh` before anything else.
