import fs from "node:fs";
import path from "node:path";

export interface EnvGuide {
  category: string;
  label: string;
  howToGet: string;
  setupUrl?: string;
  isSecret: boolean;
}

export interface EnvEntry {
  key: string;
  value: string;
  maskedValue: string;
  isConfigured: boolean;
  category: string;
  label: string;
  howToGet: string;
  setupUrl?: string;
  isSecret: boolean;
}

const ROOT_ENV_PATH = path.resolve(process.cwd(), "..", ".env");
const FE_ENV_PATH = path.resolve(process.cwd(), ".env.local");
const SYNC_TO_FE_PREFIXES = ["GEMINI_", "LINE_", "WA_CLOUD_", "NEXT_PUBLIC_"];

const ENV_GUIDES: Record<string, EnvGuide> = {
  APP_ENV: {
    category: "Sistem & Aplikasi",
    label: "Mode Lingkungan",
    howToGet: "Isi 'local' untuk pengembangan laptop atau 'production' untuk VPS.",
    isSecret: false,
  },
  APP_URL: {
    category: "Sistem & Aplikasi",
    label: "URL Publik Aplikasi",
    howToGet: "Gunakan domain/subdomain HTTPS aktif di VPS (contoh: https://cs.domainkamu.com) agar webhook WA & LINE valid.",
    isSecret: false,
  },
  APP_KEY: {
    category: "Sistem & Aplikasi",
    label: "Kunci Enkripsi Laravel",
    howToGet: "Jalankan 'php artisan key:generate --show' di folder backend Laravel pada VPS.",
    isSecret: true,
  },
  DB_HOST: {
    category: "Database & Queue",
    label: "Host MySQL",
    howToGet: "Biarkan 'mysql' saat memakai docker-compose.yml, atau isi IP server database jika eksternal.",
    isSecret: false,
  },
  DB_PORT: {
    category: "Database & Queue",
    label: "Port MySQL",
    howToGet: "Default MySQL adalah 3306.",
    isSecret: false,
  },
  DB_DATABASE: {
    category: "Database & Queue",
    label: "Nama Database MySQL",
    howToGet: "Nama database utama (default: smartcs_rag, otomatis dibuat saat container MySQL pertama kali jalan).",
    isSecret: false,
  },
  DB_USERNAME: {
    category: "Database & Queue",
    label: "Username MySQL",
    howToGet: "Username database aplikasi (default: smartcs).",
    isSecret: false,
  },
  DB_PASSWORD: {
    category: "Database & Queue",
    label: "Password MySQL",
    howToGet: "Buat password acak kuat (minimal 16 karakter). JANGAN pakai default di VPS produksi.",
    isSecret: true,
  },
  DB_ROOT_PASSWORD: {
    category: "Database & Queue",
    label: "Root Password MySQL",
    howToGet: "Buat password acak kuat khusus admin MySQL di container Docker.",
    isSecret: true,
  },
  REDIS_HOST: {
    category: "Database & Queue",
    label: "Host Redis",
    howToGet: "Biarkan 'redis' saat memakai docker-compose.yml.",
    isSecret: false,
  },
  REDIS_PORT: {
    category: "Database & Queue",
    label: "Port Redis",
    howToGet: "Default Redis adalah 6379.",
    isSecret: false,
  },
  QDRANT_URL: {
    category: "AI & RAG",
    label: "URL Qdrant Vector DB",
    howToGet: "Default 'http://qdrant:6333' (gratis via Docker di VPS), atau URL Qdrant Cloud jika memakai managed.",
    setupUrl: "https://qdrant.tech/documentation/",
    isSecret: false,
  },
  QDRANT_COLLECTION: {
    category: "AI & RAG",
    label: "Nama Koleksi Vektor",
    howToGet: "Nama koleksi indeks produk & panduan RAG (default: smartcs_products).",
    isSecret: false,
  },
  QDRANT_API_KEY: {
    category: "AI & RAG",
    label: "API Key Qdrant (Opsional)",
    howToGet: "Kosongkan jika memakai Docker Qdrant lokal di jaringan internal VPS. Isi hanya jika pakai Qdrant Cloud.",
    isSecret: true,
  },
  GEMINI_API_KEY: {
    category: "AI & RAG",
    label: "Gemini API Key",
    howToGet: "Buka Google AI Studio -> API Keys -> klik 'Create API key' atau Copy key yang sudah ada (Free tier tersedia).",
    setupUrl: "https://aistudio.google.com/api-keys",
    isSecret: true,
  },
  GEMINI_CHAT_MODEL: {
    category: "AI & RAG",
    label: "Model Chat Gemini",
    howToGet: "Disarankan 'gemini-2.5-flash' agar balasan CS cepat dan hemat biaya.",
    isSecret: false,
  },
  GEMINI_EMBEDDING_MODEL: {
    category: "AI & RAG",
    label: "Model Embedding RAG",
    howToGet: "Gunakan 'gemini-embedding-001' untuk mengubah katalog & FAQ menjadi vektor pencarian.",
    isSecret: false,
  },
  RAG_MIN_SIMILARITY: {
    category: "AI & RAG",
    label: "Ambang Kemiripan Vektor",
    howToGet: "Rentang 0.50–0.95 (default 0.72). Jika skor di bawah nilai ini, bot diam & alihkan ke admin.",
    isSecret: false,
  },
  RAG_REPLY_DELAY_MS: {
    category: "AI & RAG",
    label: "Jeda Ketik Natural (ms)",
    howToGet: "Default 2500 (2,5 detik) agar balasan bot terasa seperti admin manusia.",
    isSecret: false,
  },
  EVOLUTION_API_URL: {
    category: "WhatsApp (Evolution API)",
    label: "URL Evolution API",
    howToGet: "Default 'http://evolution-api:8080' di dalam jaringan Docker VPS.",
    setupUrl: "https://doc.evolution-api.com/",
    isSecret: false,
  },
  EVOLUTION_API_KEY: {
    category: "WhatsApp (Evolution API)",
    label: "API Key Evolution API",
    howToGet: "String acak buatan sendiri (sudah di-generate otomatis). Dipakai saat autentikasi ke Evolution API.",
    isSecret: true,
  },
  EVOLUTION_INSTANCE_DEFAULT: {
    category: "WhatsApp (Evolution API)",
    label: "Nama Instance WA Default",
    howToGet: "Nama instance nomor WA utama (default: allsound-main). Bisa ditambah instance lain untuk multi-nomor.",
    isSecret: false,
  },
  WEBHOOK_SECRET: {
    category: "WhatsApp (Evolution API)",
    label: "Secret Validasi Webhook",
    howToGet: "String acak buatan sendiri (sudah di-generate otomatis) dikirim lewat header X-Webhook-Secret.",
    isSecret: true,
  },
  WA_CLOUD_PHONE_NUMBER_ID: {
    category: "Meta WA Cloud API",
    label: "Phone Number ID (Meta)",
    howToGet: "Meta for Developers -> pilih App -> WhatsApp -> API Setup -> salin 'Phone number ID'. (Butuh Business Portfolio.)",
    setupUrl: "https://developers.facebook.com/apps/",
    isSecret: false,
  },
  WA_CLOUD_ACCESS_TOKEN: {
    category: "Meta WA Cloud API",
    label: "Access Token (Meta)",
    howToGet: "Meta for Developers -> WhatsApp -> API Setup -> salin Temporary/System User Access Token.",
    setupUrl: "https://developers.facebook.com/apps/",
    isSecret: true,
  },
  WA_CLOUD_VERIFY_TOKEN: {
    category: "Meta WA Cloud API",
    label: "Verify Token Webhook Meta",
    howToGet: "Buat string acak sendiri lalu samakan nilainya saat mengatur Callback URL Webhook di dashboard Meta.",
    isSecret: true,
  },
  LINE_CHANNEL_ACCESS_TOKEN: {
    category: "LINE Messaging API",
    label: "Channel Access Token (LINE)",
    howToGet: "LINE Developers Console -> pilih channel Allsound Kartuku (2013471780) -> tab Messaging API -> scroll paling bawah -> klik 'Issue' / Copy.",
    setupUrl: "https://developers.line.biz/console/channel/2013471780/messaging-api",
    isSecret: true,
  },
  LINE_CHANNEL_SECRET: {
    category: "LINE Messaging API",
    label: "Channel Secret (LINE)",
    howToGet: "LINE Developers Console -> pilih channel Allsound Kartuku (2013471780) -> tab Basic settings -> bagian 'Channel secret' -> Copy.",
    setupUrl: "https://developers.line.biz/console/channel/2013471780",
    isSecret: true,
  },
  PARTNER_API_BASE_URL: {
    category: "API Mitra Taiwan",
    label: "Base URL API Produk Mitra",
    howToGet: "Minta dokumentasi & URL produksi/sandbox API katalog produk/stok dari tim Pak Anas (Allsound / Kartuku Taiwan).",
    isSecret: false,
  },
  PARTNER_API_KEY: {
    category: "API Mitra Taiwan",
    label: "API Key Mitra Taiwan",
    howToGet: "Diberikan tim mitra setelah IP publik statis VPS kamu didaftarkan ke daftar IP whitelist mereka.",
    isSecret: true,
  },
  PARTNER_SYNC_CRON: {
    category: "API Mitra Taiwan",
    label: "Jadwal Sync Katalog Penuh",
    howToGet: "Format cron (default '0 3 * * *' = setiap jam 03:00 pagi).",
    isSecret: false,
  },
  PARTNER_STOCK_SYNC_CRON: {
    category: "API Mitra Taiwan",
    label: "Jadwal Sync Stok Cepat",
    howToGet: "Format cron (default '*/10 * * * *' = setiap 10 menit).",
    isSecret: false,
  },
  PAYMENT_GATEWAY_BASE_URL: {
    category: "Payment Gateway (Fase 2)",
    label: "Base URL Payment Gateway",
    howToGet: "Menyusul pada Fase 2 (fitur Purchasing & QR Code pembayaran Taiwan) dari dokumentasi mitra.",
    isSecret: false,
  },
  PAYMENT_GATEWAY_API_KEY: {
    category: "Payment Gateway (Fase 2)",
    label: "API Key Payment Gateway",
    howToGet: "Menyusul pada Fase 2 dari tim mitra setelah sandbox/produksi siap.",
    isSecret: true,
  },
  NEXT_PUBLIC_API_URL: {
    category: "Sistem & Aplikasi",
    label: "URL Backend untuk Frontend",
    howToGet: "Isi 'https://domainkamu.com/api' di VPS produksi.",
    isSecret: false,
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
