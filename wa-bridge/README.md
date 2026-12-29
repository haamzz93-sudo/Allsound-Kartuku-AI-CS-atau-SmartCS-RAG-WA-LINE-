# wa-bridge (Baileys WhatsApp Bridge)

Jembatan WhatsApp ringan berbasis **Baileys** (*Linked Devices* / QR Code) — **tidak membutuhkan Meta Business Portfolio maupun Docker**.

## Menjalankan di Laptop (Testing)

Pastikan server dashboard `frontend-nextjs` sudah jalan di `http://localhost:3000`, lalu di terminal baru:

```bash
cd wa-bridge
npm install
npm start
```

Scan **QR Code** yang muncul di terminal lewat:
**WhatsApp di HP → Perangkat Tertaut → Tautkan Perangkat**

Sesi login tersimpan permanen di `wa-bridge/auth_info/` (*gitignored*), jadi tidak perlu scan ulang setiap kali restart.

## Menjalankan 24/7 Non-Stop di VPS (PM2)

Di server VPS Ubuntu (setelah build `frontend-nextjs` dengan `npm run build`):

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

PM2 akan otomatis:
- Menjalankan **dashboard + API RAG** (`smartcs-web`) dan **`wa-bridge`** (`smartcs-wa-bridge`) 24 jam penuh.
- Me-restart otomatis jika terjadi crash atau VPS reboot.
