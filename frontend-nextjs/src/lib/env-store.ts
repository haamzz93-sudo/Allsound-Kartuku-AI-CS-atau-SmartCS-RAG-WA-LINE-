import fs from "node:fs";
import path from "node:path";

export interface EnvGuide {
  category: string;
  label: string;
  howToGet: string;
  steps: string[];
  setupUrl?: string;
  isSecret: boolean;
  canGenerate?: "hex" | "laravel_key" | "password";
}

export interface EnvEntry {
  key: string;
  value: string;
  maskedValue: string;
  isConfigured: boolean;
  category: string;
  label: string;
  howToGet: string;
  steps: string[];
  setupUrl?: string;
  isSecret: boolean;
  canGenerate?: "hex" | "laravel_key" | "password";
}

const ROOT_ENV_PATH = path.resolve(process.cwd(), "..", ".env");
const FE_ENV_PATH = path.resolve(process.cwd(), ".env.local");
const SYNC_TO_FE_PREFIXES = ["GEMINI_", "LINE_", "WA_CLOUD_", "NEXT_PUBLIC_", "SMTP_", "NOTIFY_"];

const ENV_GUIDES: Record<string, EnvGuide> = {
  APP_ENV: {
    category: "Sistem & Aplikasi",
    label: "Mode Lingkungan",
    howToGet: "Isi 'local' untuk pengembangan laptop atau 'production' untuk VPS.",
    steps: [
      "Gunakan 'local' saat mencoba di laptop agar log error detail mudah dilihat.",
      "Ubah menjadi 'production' saat sudah deploy ke server VPS publik.",
    ],
    isSecret: false,
  },
  APP_URL: {
    category: "Sistem & Aplikasi",
    label: "URL Publik Aplikasi",
    howToGet: "Gunakan domain/subdomain HTTPS aktif di VPS agar webhook WA & LINE valid.",
    steps: [
      "Siapkan domain/subdomain (mis. cs.domainkamu.com) lalu arahkan A-record DNS ke IP publik VPS.",
      "Aktifkan SSL/HTTPS menggunakan Certbot (Nginx) atau Caddy.",
      "Isi lengkap dengan https:// tanpa garis miring di akhir (contoh: https://cs.domainkamu.com).",
    ],
    isSecret: false,
  },
  APP_KEY: {
    category: "Sistem & Aplikasi",
    label: "Kunci Enkripsi Laravel",
    howToGet: "Wajib acak 32 byte dalam format base64:... untuk keamanan enkripsi Laravel.",
    steps: [
      "Klik tombol 'Generate' di samping kanan untuk membuat kunci base64:... secara instan, ATAU",
      "Jalankan perintah di terminal VPS: php artisan key:generate --show",
      "Simpan hasilnya lalu restart container backend.",
    ],
    isSecret: true,
    canGenerate: "laravel_key",
  },
  DB_HOST: {
    category: "Database & Queue",
    label: "Host MySQL",
    howToGet: "Biarkan 'mysql' saat memakai docker-compose.yml.",
    steps: [
      "Jika memakai docker-compose.yml bawaan repo, biarkan nilainya 'mysql'.",
      "Jika database MySQL berada di server terpisah, isi IP/hostname server tersebut.",
    ],
    isSecret: false,
  },
  DB_PORT: {
    category: "Database & Queue",
    label: "Port MySQL",
    howToGet: "Default MySQL adalah 3306.",
    steps: ["Biarkan 3306 kecuali server database kamu memakai port kustom."],
    isSecret: false,
  },
  DB_DATABASE: {
    category: "Database & Queue",
    label: "Nama Database MySQL",
    howToGet: "Nama database utama (default: smartcs_rag).",
    steps: [
      "Saat 'docker compose up -d' pertama kali dijalankan, MySQL otomatis membuat database ini.",
      "Skema tabel dari backend-laravel/database/schema.sql ikut diimpor otomatis.",
    ],
    isSecret: false,
  },
  DB_USERNAME: {
    category: "Database & Queue",
    label: "Username MySQL",
    howToGet: "Username database aplikasi (default: smartcs).",
    steps: ["Tidak perlu daftar ke mana-mana; cukup tentukan username aplikasi sebelum Docker pertama dijalankan."],
    isSecret: false,
  },
  DB_PASSWORD: {
    category: "Database & Queue",
    label: "Password MySQL",
    howToGet: "Buat password acak kuat (minimal 16 karakter) sebelum deploy VPS.",
    steps: [
      "Klik tombol 'Generate' untuk membuat password acak kuat secara otomatis.",
      "Jangan gunakan password default di server VPS publik.",
    ],
    isSecret: true,
    canGenerate: "password",
  },
  DB_ROOT_PASSWORD: {
    category: "Database & Queue",
    label: "Root Password MySQL",
    howToGet: "Password acak kuat khusus admin root MySQL di container Docker.",
    steps: [
      "Klik tombol 'Generate' untuk membuat password root acak kuat.",
      "Simpan baik-baik di password manager; jangan bagikan ke chat publik.",
    ],
    isSecret: true,
    canGenerate: "password",
  },
  REDIS_HOST: {
    category: "Database & Queue",
    label: "Host Redis",
    howToGet: "Biarkan 'redis' saat memakai docker-compose.yml.",
    steps: ["Biarkan 'redis' bila menggunakan Docker Compose bawaan repo."],
    isSecret: false,
  },
  REDIS_PORT: {
    category: "Database & Queue",
    label: "Port Redis",
    howToGet: "Default Redis adalah 6379.",
    steps: ["Biarkan 6379 kecuali layanan Redis kamu memakai port kustom."],
    isSecret: false,
  },
  QDRANT_URL: {
    category: "AI & RAG",
    label: "URL Qdrant Vector DB",
    howToGet: "Default 'http://qdrant:6333' (gratis via Docker di VPS).",
    steps: [
      "Untuk self-hosted di VPS: biarkan 'http://qdrant:6333' (gratis, tidak perlu API key).",
      "Untuk Qdrant Cloud: daftar di cloud.qdrant.io -> buat cluster gratis -> salin Cluster URL-nya.",
    ],
    setupUrl: "https://qdrant.tech/documentation/",
    isSecret: false,
  },
  QDRANT_COLLECTION: {
    category: "AI & RAG",
    label: "Nama Koleksi Vektor",
    howToGet: "Nama koleksi indeks produk & panduan RAG (default: smartcs_products).",
    steps: ["Biarkan 'smartcs_products'. Sistem otomatis memakai nama ini saat proses embedding pertama."],
    isSecret: false,
  },
  QDRANT_API_KEY: {
    category: "AI & RAG",
    label: "API Key Qdrant (Opsional)",
    howToGet: "Kosongkan jika memakai Docker Qdrant lokal di jaringan internal VPS.",
    steps: [
      "Self-hosted Docker di VPS: biarkan kosong.",
      "Qdrant Cloud: buka dashboard cluster -> menu API Keys -> klik Create -> tempel di sini.",
    ],
    isSecret: true,
  },
  GEMINI_API_KEY: {
    category: "AI & RAG",
    label: "Gemini API Key",
    howToGet: "Ambil dari Google AI Studio (Free tier tersedia).",
    steps: [
      "Buka https://aistudio.google.com/api-keys dan login dengan akun Google.",
      "Klik 'Create API key' (atau gunakan key 'Default Gemini API Key' yang sudah ada).",
      "Klik ikon Copy lalu tempel di sini. Jangan bagikan key asli di chat publik.",
    ],
    setupUrl: "https://aistudio.google.com/api-keys",
    isSecret: true,
  },
  GEMINI_CHAT_MODEL: {
    category: "AI & RAG",
    label: "Model Chat Gemini",
    howToGet: "Disarankan 'gemini-2.5-flash' agar balasan CS cepat dan hemat biaya.",
    steps: ["Biarkan 'gemini-2.5-flash' untuk kecepatan respon optimal di WhatsApp/LINE."],
    isSecret: false,
  },
  GEMINI_EMBEDDING_MODEL: {
    category: "AI & RAG",
    label: "Model Embedding RAG",
    howToGet: "Gunakan 'gemini-embedding-001' untuk mengubah katalog & FAQ menjadi vektor.",
    steps: ["Biarkan 'gemini-embedding-001'. Mendukung Bahasa Indonesia dan Mandarin (Taiwan)."],
    isSecret: false,
  },
  RAG_MIN_SIMILARITY: {
    category: "AI & RAG",
    label: "Ambang Kemiripan Vektor",
    howToGet: "Rentang 0.50–0.95 (default 0.72).",
    steps: [
      "Semakin tinggi angka (mis. 0.80), bot semakin ketat dan hanya menjawab yang sangat cocok.",
      "Jika skor di bawah ambang ini, bot diam dan menandai chat menjadi 'Perlu Admin'.",
    ],
    isSecret: false,
  },
  RAG_REPLY_DELAY_MS: {
    category: "AI & RAG",
    label: "Jeda Ketik Natural (ms)",
    howToGet: "Default 2500 (2,5 detik) agar balasan terasa natural.",
    steps: ["Ubah sesuai selera dalam milidetik (2000 = 2 detik, 4000 = 4 detik)."],
    isSecret: false,
  },
  EVOLUTION_API_URL: {
    category: "WhatsApp (Evolution API)",
    label: "URL Evolution API",
    howToGet: "Default 'http://evolution-api:8080' di dalam jaringan Docker VPS.",
    steps: [
      "Biarkan 'http://evolution-api:8080' saat memakai docker-compose.yml.",
      "Jika memakai server Evolution API terpisah, masukkan URL publiknya.",
    ],
    setupUrl: "https://doc.evolution-api.com/",
    isSecret: false,
  },
  EVOLUTION_API_KEY: {
    category: "WhatsApp (Evolution API)",
    label: "API Key Evolution API",
    howToGet: "String acak buatan sendiri (bukan daftar ke pihak ketiga).",
    steps: [
      "Sudah di-generate otomatis. Bisa diganti kapan saja dengan tombol 'Generate'.",
      "Dipakai backend Laravel saat memanggil endpoint kirim pesan & buat instance QR di Evolution API.",
    ],
    isSecret: true,
    canGenerate: "hex",
  },
  EVOLUTION_INSTANCE_DEFAULT: {
    category: "WhatsApp (Evolution API)",
    label: "Nama Instance WA Default",
    howToGet: "Nama bebas untuk instance nomor WhatsApp utama.",
    steps: [
      "Gunakan huruf kecil tanpa spasi (default: allsound-main).",
      "Untuk multi-nomor, buat instance baru lewat Evolution API Manager dan daftarkan di menu Kanal.",
    ],
    isSecret: false,
  },
  WEBHOOK_SECRET: {
    category: "WhatsApp (Evolution API)",
    label: "Secret Validasi Webhook",
    howToGet: "String acak buatan sendiri untuk melindungi endpoint webhook dari spam.",
    steps: [
      "Sudah di-generate otomatis (atau klik 'Generate' untuk memperbarui).",
      "Kirim nilai yang sama di header X-Webhook-Secret saat mendaftarkan webhook di Evolution API.",
    ],
    isSecret: true,
    canGenerate: "hex",
  },
  WA_CLOUD_PHONE_NUMBER_ID: {
    category: "Meta WA Cloud API",
    label: "Phone Number ID (Meta)",
    howToGet: "Diambil dari Meta for Developers -> WhatsApp -> API Setup.",
    steps: [
      "Login di https://developers.facebook.com/apps/ (akun FB lama atau setelah cooldown ±1 jam).",
      "Klik Create App -> pilih Use Case 'Connect with customers through WhatsApp' -> pilih Business Portfolio.",
      "Masuk ke menu WhatsApp -> API Setup -> salin angka 'Phone number ID'.",
    ],
    setupUrl: "https://developers.facebook.com/apps/",
    isSecret: false,
  },
  WA_CLOUD_ACCESS_TOKEN: {
    category: "Meta WA Cloud API",
    label: "Access Token (Meta)",
    howToGet: "Diambil dari Meta for Developers -> WhatsApp -> API Setup (atau System User).",
    steps: [
      "Untuk testing cepat: buka WhatsApp -> API Setup -> salin 'Temporary access token' (aktif 24 jam).",
      "Untuk produksi permanen: buka Meta Business Settings -> System Users -> buat token dengan izin whatsapp_business_messaging.",
    ],
    setupUrl: "https://developers.facebook.com/apps/",
    isSecret: true,
  },
  WA_CLOUD_VERIFY_TOKEN: {
    category: "Meta WA Cloud API",
    label: "Verify Token Webhook Meta",
    howToGet: "String acak buatan sendiri yang dicocokkan di dashboard Meta.",
    steps: [
      "Klik tombol 'Generate' di samping kanan lalu simpan.",
      "Di Meta Developers -> WhatsApp -> Configuration -> Webhook, isi Verify Token dengan nilai yang persis sama.",
    ],
    isSecret: true,
    canGenerate: "hex",
  },
  LINE_CHANNEL_ACCESS_TOKEN: {
    category: "LINE Messaging API",
    label: "Channel Access Token (LINE)",
    howToGet: "Diambil dari LINE Developers Console -> tab Messaging API (long-lived).",
    steps: [
      "Buka https://developers.line.biz/console/channel/2013471780/messaging-api",
      "Scroll paling bawah sampai bagian 'Channel access token (long-lived)'.",
      "Klik ikon Copy di samping kanan kotak token (sebelah tombol Reissue) lalu tempel di sini.",
    ],
    setupUrl: "https://developers.line.biz/console/channel/2013471780/messaging-api",
    isSecret: true,
  },
  LINE_CHANNEL_SECRET: {
    category: "LINE Messaging API",
    label: "Channel Secret (LINE)",
    howToGet: "Diambil dari LINE Developers Console -> tab Basic settings.",
    steps: [
      "Buka https://developers.line.biz/console/channel/2013471780",
      "Scroll ke bagian 'Channel secret' -> klik Copy -> tempel di sini.",
      "Sudah terisi dengan akhiran ...db83.",
    ],
    setupUrl: "https://developers.line.biz/console/channel/2013471780",
    isSecret: true,
  },
  PARTNER_API_BASE_URL: {
    category: "API Mitra Taiwan",
    label: "Base URL API Produk Mitra",
    howToGet: "Minta dari tim teknis Pak Anas (Allsound / Kartuku Taiwan).",
    steps: [
      "Kirim daftar kebutuhan di docs/API_REQUIREMENTS_MITRA.md ke Pak Anas.",
      "Minta URL produksi & sandbox (jika ada) untuk endpoint produk/stok.",
    ],
    isSecret: false,
  },
  PARTNER_API_KEY: {
    category: "API Mitra Taiwan",
    label: "API Key Mitra Taiwan",
    howToGet: "Diberikan tim mitra setelah IP publik statis VPS di-whitelist.",
    steps: [
      "Cek IP publik statis VPS kamu (contoh: jalankan 'curl ifconfig.me' di terminal VPS).",
      "Kirim IP tersebut ke Pak Anas untuk didaftarkan ke IP whitelist.",
      "Tempel API key / token yang diberikan mitra ke sini.",
    ],
    isSecret: true,
  },
  PARTNER_SYNC_CRON: {
    category: "API Mitra Taiwan",
    label: "Jadwal Sync Katalog Penuh",
    howToGet: "Format cron (default '0 3 * * *' = tiap jam 03:00 pagi).",
    steps: [
      "Format: menit jam tanggal bulan hari.",
      "'0 3 * * *' = 1x sehari jam 03:00 pagi (hemat API embedding karena pakai delta hash).",
    ],
    isSecret: false,
  },
  PARTNER_STOCK_SYNC_CRON: {
    category: "API Mitra Taiwan",
    label: "Jadwal Sync Stok Cepat",
    howToGet: "Format cron (default '*/10 * * * *' = tiap 10 menit).",
    steps: ["Ubah menjadi '*/5 * * * *' bila stok bergerak sangat cepat, atau '0 * * * *' bila cukup 1 jam sekali."],
    isSecret: false,
  },
  PAYMENT_GATEWAY_BASE_URL: {
    category: "Payment Gateway (Fase 2)",
    label: "Base URL Payment Gateway",
    howToGet: "Menyusul pada Fase 2 (fitur Purchasing & QR Code pembayaran Taiwan).",
    steps: [
      "Boleh dikosongkan selama masih fokus Fase 1 (CS otomatis RAG).",
      "Minta dokumentasi endpoint pembuatan order & callback status bayar dari tim mitra Taiwan.",
    ],
    isSecret: false,
  },
  PAYMENT_GATEWAY_API_KEY: {
    category: "Payment Gateway (Fase 2)",
    label: "API Key Payment Gateway",
    howToGet: "Menyusul pada Fase 2 dari tim mitra setelah sandbox/produksi siap.",
    steps: ["Gunakan kredensial sandbox terlebih dahulu saat uji coba QR Code pembayaran."],
    isSecret: true,
  },
  NEXT_PUBLIC_API_URL: {
    category: "Sistem & Aplikasi",
    label: "URL Backend untuk Frontend",
    howToGet: "Isi 'https://domainkamu.com/api' di VPS produksi.",
    steps: [
      "Saat di laptop lokal, endpoint lokal Next.js sudah otomatis berjalan di /api.",
      "Saat di VPS dengan Nginx, isi menjadi https://domainkamu.com/api.",
    ],
    isSecret: false,
  },
  NOTIFY_CS_EMAIL: {
    category: "Notifikasi CS (Email)",
    label: "Email Tujuan Alert CS",
    howToGet: "Isi email CS / admin penerima notifikasi saat chat Perlu Admin atau Ambil Alih.",
    steps: [
      "Contoh: antigravitypityai@gmail.com (default aktif).",
      "Setiap chat stok 0 atau di luar katalog otomatis dicatat di tabel cs_notifications dan dikirim ke email ini jika SMTP sudah aktif.",
    ],
    isSecret: false,
  },
  SMTP_HOST: {
    category: "Notifikasi CS (Email)",
    label: "Host SMTP",
    howToGet: "Default Gmail adalah 'smtp.gmail.com'.",
    steps: ["Biarkan 'smtp.gmail.com' jika memakai email Gmail."],
    isSecret: false,
  },
  SMTP_PORT: {
    category: "Notifikasi CS (Email)",
    label: "Port SMTP",
    howToGet: "Default SSL Gmail adalah 465.",
    steps: ["Gunakan 465 (SSL) atau 587 (TLS)."],
    isSecret: false,
  },
  SMTP_USER: {
    category: "Notifikasi CS (Email)",
    label: "Akun Pengirim SMTP (Gmail)",
    howToGet: "Isi alamat email Gmail pengirim (contoh: antigravitypityai@gmail.com).",
    steps: ["Aktifkan 2-Step Verification di Google Account terlebih dahulu."],
    setupUrl: "https://myaccount.google.com/apppasswords",
    isSecret: false,
  },
  SMTP_PASS: {
    category: "Notifikasi CS (Email)",
    label: "App Password SMTP Gmail",
    howToGet: "Buat 16 karakter App Password di Google Account -> Security -> App passwords.",
    steps: [
      "Buka https://myaccount.google.com/apppasswords (login ke Gmail pengirim).",
      "Buat App Password baru bernama 'SmartCS RAG'.",
      "Tempel 16 karakter tersebut ke sini (JANGAN pakai password Gmail biasa).",
    ],
    setupUrl: "https://myaccount.google.com/apppasswords",
    isSecret: true,
  },
};

function ensureEnvFile(): string {
  if (!fs.existsSync(ROOT_ENV_PATH)) {
    const examplePath = path.resolve(process.cwd(), "..", ".env.example");
    if (fs.existsSync(examplePath)) {
      fs.copyFileSync(examplePath, ROOT_ENV_PATH);
    } else {
      fs.writeFileSync(ROOT_ENV_PATH, "", "utf8");
    }
  }
  return ROOT_ENV_PATH;
}

function maskValue(value: string, isSecret: boolean): string {
  if (!value) return "";
  if (!isSecret) return value;
  if (value.length <= 6) return "••••••";
  return `••••••••${value.slice(-4)}`;
}

function isConfiguredValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes("CHANGE_ME")) return false;
  if (trimmed.includes(".example")) return false;
  return true;
}

function inferGuide(key: string): EnvGuide {
  if (ENV_GUIDES[key]) return ENV_GUIDES[key];
  const upper = key.toUpperCase();
  const isSecret =
    upper.includes("KEY") ||
    upper.includes("SECRET") ||
    upper.includes("TOKEN") ||
    upper.includes("PASSWORD");
  return {
    category: "Kustom",
    label: key,
    howToGet: "Variabel tambahan yang disimpan langsung di file .env lokal/VPS.",
    steps: ["Tambahkan nilai sesuai dokumentasi layanan yang digunakan lalu simpan."],
    isSecret,
  };
}

export function readEnvEntries(): {
  entries: EnvEntry[];
  rawEnv: string;
  filePath: string;
} {
  const envPath = ensureEnvFile();
  const rawEnv = fs.readFileSync(envPath, "utf8");
  const lines = rawEnv.split(/\r?\n/);
  const entries: EnvEntry[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    const guide = inferGuide(key);
    entries.push({
      key,
      value,
      maskedValue: maskValue(value, guide.isSecret),
      isConfigured: isConfiguredValue(value),
      ...guide,
    });
  }

  return { entries, rawEnv, filePath: ".env" };
}

function syncKeyToFrontendEnv(key: string, value: string | null): void {
  const shouldSync = SYNC_TO_FE_PREFIXES.some((prefix) =>
    key.startsWith(prefix)
  );
  if (!shouldSync) return;

  const current = fs.existsSync(FE_ENV_PATH)
    ? fs.readFileSync(FE_ENV_PATH, "utf8")
    : "";
  const lines = current ? current.split(/\r?\n/) : [];
  let found = false;
  const nextLines: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith(`${key}=`)) {
      found = true;
      if (value !== null) {
        nextLines.push(`${key}=${value}`);
      }
      continue;
    }
    nextLines.push(line);
  }

  if (!found && value !== null) {
    nextLines.push(`${key}=${value}`);
  }

  fs.writeFileSync(
    FE_ENV_PATH,
    nextLines.filter((l, i, arr) => i < arr.length - 1 || l !== "").join("\n") +
      "\n",
    "utf8"
  );
}

export function upsertEnvKey(rawKey: string, rawValue: string): void {
  const key = rawKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  if (!key) throw new Error("Nama variabel tidak valid.");
  const envPath = ensureEnvFile();
  const content = fs.readFileSync(envPath, "utf8");
  const lines = content.split(/\r?\n/);
  const safeVal = rawValue.includes(" ") ? `"${rawValue}"` : rawValue;
  let updated = false;

  const nextLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("#") && trimmed.startsWith(`${key}=`)) {
      updated = true;
      return `${key}=${safeVal}`;
    }
    return line;
  });

  if (!updated) {
    nextLines.push(`${key}=${safeVal}`);
  }

  fs.writeFileSync(envPath, nextLines.join("\n"), "utf8");
  syncKeyToFrontendEnv(key, safeVal);
}

export function deleteEnvKey(rawKey: string): void {
  const key = rawKey.trim().toUpperCase();
  const envPath = ensureEnvFile();
  const content = fs.readFileSync(envPath, "utf8");
  const nextLines = content
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith(`${key}=`));
  fs.writeFileSync(envPath, nextLines.join("\n"), "utf8");
  syncKeyToFrontendEnv(key, null);
}
