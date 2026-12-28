# SmartCS RAG — Allsound & Kartuku Taiwan

Sistem layanan pelanggan (CS) otomatis multi-kanal (**WhatsApp** dan **LINE Messenger**) berbasis **Retrieval-Augmented Generation (RAG)** dengan arsitektur modular siap **SaaS (multi-tenant)** dan integrasi API produk resmi mitra.

## Ringkasan Arsitektur

- **Frontend (`frontend-nextjs/`):** Dashboard web bergaya WA Web (Next.js App Router, TypeScript, Tailwind CSS) untuk memantau inbox, *human takeover*, katalog produk, pengaturan *system prompt* CS, dan status kanal WA/LINE.
- **Backend (`backend-laravel/`):** Orkestrator berbasis PHP/Laravel dengan pola **Adapter** (`EvolutionApiAdapter`, `LineMessagingAdapter`, `WhatsAppCloudAdapter`), sinkronisasi API mitra (*IP whitelist*), *intent routing* (CS RAG vs. transaksi QR Code tahap 2), serta validasi keras stok di MySQL.
- **Database & RAG:** MySQL 8 (`utf8mb4` untuk dukungan Bahasa Indonesia & Mandarin), Redis (antrean & *debounce*), dan Qdrant (indeks vektor dengan filter `tenant_id`).
- **Gateway Pesan:** **Evolution API** (multi-instance WebSocket via QR Code / *pairing code*), dengan antarmuka adapter yang siap ditambah **LINE Messaging API** atau **WhatsApp Business Cloud API**.

## Aturan Utama RAG (Anti-Halusinasi)

1. Pencarian kandidat produk menggabungkan kecocokan eksak SKU di MySQL dan kemiripan vektor di Qdrant.
2. Backend melakukan pengecekan deterministik terhadap kolom `stock` dan `is_active` di MySQL.
3. **Jika produk tidak ditemukan atau `stock <= 0`**, bot **tidak mengirim balasan otomatis** (`SKIPPED`) dan mengubah status percakapan menjadi **Perlu Admin** agar ditangani manual.
4. Ketika admin membalas langsung dari HP (`fromMe`), bot otomatis dijeda (`HUMAN_TAKEOVER`).

## Menjalankan Dashboard Frontend Secara Lokal

```bash
cd frontend-nextjs
npm install
npm run dev
```

Buka `http://localhost:3000`. Saat backend belum terhubung ke API mitra, dashboard otomatis menampilkan penanda mode pratinjau lokal (*sample fixtures*).

## Deployment di VPS (Docker Compose)

1. Salin `.env.example` menjadi `.env`, lalu isi seluruh kunci rahasia (`DB_PASSWORD`, `EVOLUTION_API_KEY`, `GEMINI_API_KEY`, `PARTNER_API_KEY`, `WEBHOOK_SECRET`).
2. Daftarkan **IP publik statis VPS** ke daftar *IP whitelist* API mitra Taiwan.
3. Jalankan seluruh layanan:

```bash
docker compose up -d --build
```

4. Buat *instance* WhatsApp di Evolution API, arahkan webhook ke `https://domain-anda/api/webhooks/evolution`, lalu tautkan nomor WA melalui QR Code atau *pairing code*.

## Dokumentasi Pendukung

- [docs/API_REQUIREMENTS_MITRA.md](docs/API_REQUIREMENTS_MITRA.md) — daftar kebutuhan akses API & *IP whitelist* untuk tim mitra (Pak Anas).
- [docs/BLACKBOX_TEST_CASES.md](docs/BLACKBOX_TEST_CASES.md) — skenario *Black Box Testing* fungsional bersama mitra.
- `.agents/skills/` — panduan `anti-slop-design` dan `anti-ui-slop` dari `sickn33/agentic-awesome-skills`.
