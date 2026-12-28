# Checklist Kebutuhan Teknis dari Mitra (Allsound & Kartuku Taiwan)

Dokumen ini digunakan untuk koordinasi integrasi API dengan tim mitra (Pak Anas / tim teknis Taiwan).

## 1. API Katalog Produk & Stok
- Base URL (production dan sandbox/staging jika tersedia)
- Metode autentikasi (API Key header / Bearer Token / HMAC)
- Endpoint daftar produk (nama, nomor/SKU, harga TWD/IDR, stok, status aktif, kategori, deskripsi)
- Endpoint cek stok per SKU (untuk sinkronisasi cepat tiap 10 menit jika dibutuhkan)
- Rate limit dan format pagination

## 2. IP Whitelist VPS
- IP publik statis VPS yang akan didaftarkan: `ISI_IP_VPS_DI_SINI`
- Konfirmasi waktu aktif whitelist & prosedur perubahan IP jika pindah server

## 3. Knowledge Base RAG (Fase 1)
- Panduan penggunaan **Kartuku Taiwan** (registrasi, konversi TWD, bayar Shopee/Tokopedia/GoPay/GoFood, isi pulsa)
- Daftar 20–30 pertanyaan paling sering ditanyakan pelanggan (FAQ)
- Aturan gaya bahasa CS (formal/santai, sapaan, batasan klaim)
- Kontak eskalasi admin manusia jika bot tidak menjawab

## 4. Kanal Pesan
- Nomor WhatsApp khusus testing untuk tautan *Linked Devices* (QR Code / *pairing code*)
- Untuk fase ekspansi: Channel Access Token & Channel Secret dari **LINE Developers**

## 5. API Payment Gateway Taiwan (Fase 2 — Menyusul)
- Endpoint pembuatan order pembayaran & masa berlaku kode QR
- Webhook callback status pembayaran (*paid / expired / failed*)
- Kredensial sandbox untuk pengujian
