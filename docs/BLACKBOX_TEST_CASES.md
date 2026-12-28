# Rencana Black Box Testing (Functional Testing)

Daftar skenario uji coba fungsional untuk verifikasi bersama tim mitra sebelum peluncuran.

| ID | Skenario Uji | Input Contoh | Output yang Diharapkan | Status |
|---|---|---|---|---|
| BB-01 | Tanya produk tersedia | "Ada SKU AS-001? Harga berapa?" | Bot membalas sesuai nama, harga, dan stok terbaru dari MySQL dalam < 5 detik. | Pending |
| BB-02 | Tanya produk stok 0 | "Stok AS-004 masih ada?" | Bot **tidak membalas** (`SKIPPED_OUT_OF_STOCK`), status chat berubah menjadi `NEEDS_ADMIN`. | Pending |
| BB-03 | Tanya produk tidak ada | "Jual laptop gaming RTX 5090?" | Bot **tidak membalas** (`SKIPPED_NOT_FOUND`), chat masuk antrean admin. | Pending |
| BB-04 | Panduan Kartuku Taiwan | "Cara bayar GoPay pakai dolar Taiwan gimana?" | Bot menjawab langkah sesuai dokumen *knowledge base* RAG tanpa mengarang nominal kurs. | Pending |
| BB-05 | Admin balas dari HP | Admin membalas manual lewat aplikasi WA di HP | Webhook menerima `fromMe=true`, status chat otomatis menjadi `HUMAN_TAKEOVER`, bot berhenti membalas. | Pending |
| BB-06 | Resync API mitra | Tombol/jadwal *Sync Produk* dijalankan | Data produk & stok di MySQL terbarui; hanya produk berubah yang di-re-embed ke Qdrant. | Pending |
| BB-07 | Isolasi multi-tenant | Chat masuk ke tenant A | Pencarian RAG dan MySQL hanya mengembalikan data milik tenant A (`tenant_id`). | Pending |
| BB-08 | Idempotensi webhook | Payload webhook dengan `external_message_id` sama dikirim 2 kali | Sistem mengabaikan duplikat dan hanya membalas satu kali. | Pending |
