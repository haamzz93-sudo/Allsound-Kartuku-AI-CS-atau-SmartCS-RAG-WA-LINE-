import type {
  ChannelConnection,
  Conversation,
  Product,
  Tenant,
  UserAccount,
} from "./types";

/**
 * Data contoh lokal (bukan data produksi) agar antarmuka dashboard dapat
 * ditinjau dan diuji sebelum kredensial API mitra Taiwan tersedia.
 */
export const SAMPLE_TENANTS: Tenant[] = [
  {
    id: 1,
    slug: "allsound-kartuku",
    name: "Allsound & Kartuku Taiwan",
    systemPrompt:
      "Kamu adalah asisten CS toko Allsound dan Kartuku Taiwan. Jawab singkat, ramah, dan gunakan Bahasa Indonesia yang mudah dipahami pekerja migran di Taiwan. Hanya sebutkan harga dan stok yang berasal dari data terverifikasi. Jika data tidak tersedia, jangan menebak.",
    minSimilarity: 0.72,
    replyDelayMs: 2500,
    skipWhenOutOfStock: true,
  },
  {
    id: 2,
    slug: "madiun-umkm-pilot",
    name: "Pilot UMKM Madiun (Demo)",
    systemPrompt:
      "Kamu adalah asisten informasi katalog ekspor UMKM Kabupaten Madiun untuk pasar Taiwan. Berikan keterangan berat bersih, daya tahan, dan ketersediaan stok sesuai data katalog.",
    minSimilarity: 0.75,
    replyDelayMs: 2000,
    skipWhenOutOfStock: true,
  },
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 1,
    tenantId: 1,
    sku: "AS-CHG-20W",
    name: "Adaptor Fast Charging USB-C 20W",
    nameZh: "20W 快速充電器",
    category: "Aksesoris",
    priceTwd: 290,
    stock: 18,
    isActive: true,
    lastSyncedAt: "28 Des 2026, 03:00",
  },
  {
    id: 2,
    tenantId: 1,
    sku: "KT-TOPUP-500",
    name: "Voucher Top-Up GoPay / ShopeePay (Setara)",
    nameZh: "印尼電子錢包儲值服務",
    category: "Kartuku Taiwan",
    priceTwd: 500,
    stock: 99,
    isActive: true,
    lastSyncedAt: "28 Des 2026, 15:50",
  },
  {
    id: 3,
    tenantId: 1,
    sku: "AS-AUDIO-TWS",
    name: "Earphone Wireless Bluetooth 5.3",
    nameZh: "藍牙無線耳機",
    category: "Audio",
    priceTwd: 650,
    stock: 7,
    isActive: true,
    lastSyncedAt: "28 Des 2026, 03:00",
  },
  {
    id: 4,
    tenantId: 1,
    sku: "AS-PB-10K",
    name: "Powerbank Slim 10.000 mAh PD",
    nameZh: "10000mAh 行動電源",
    category: "Aksesoris",
    priceTwd: 520,
    stock: 0,
    isActive: true,
    lastSyncedAt: "28 Des 2026, 15:50",
  },
  {
    id: 5,
    tenantId: 2,
    sku: "MDN-PCL-250",
    name: "Sambal Pecel Asli Madiun 250g (Pedas Sedang)",
    nameZh: "茉莉芬傳統花生醬",
    category: "Makanan Kering",
    priceTwd: 180,
    stock: 42,
    isActive: true,
    lastSyncedAt: "28 Des 2026, 03:00",
  },
];

export const SAMPLE_CONVERSATIONS: Conversation[] = [];

export const SAMPLE_CHANNELS: ChannelConnection[] = [
  {
    id: 1,
    tenantId: 1,
    channel: "whatsapp_evolution",
    instanceName: "allsound-main",
    phoneOrId: "+886 912-345-001",
    status: "connected",
    webhookUrl: "https://cs.example.com/api/webhooks/evolution",
    lastConnectedAt: "28 Des 2026, 21:00",
  },
  {
    id: 2,
    tenantId: 1,
    channel: "line",
    instanceName: "kartuku-line-tw",
    phoneOrId: "@kartukutaiwan",
    status: "awaiting_qr",
    webhookUrl: "https://cs.example.com/api/webhooks/line",
    lastConnectedAt: "Menunggu konfigurasi token",
  },
  {
    id: 3,
    tenantId: 1,
    channel: "whatsapp_cloud",
    instanceName: "meta-cloud-backup",
    phoneOrId: "Belum diisi",
    status: "disconnected",
    webhookUrl: "https://cs.example.com/api/webhooks/whatsapp-cloud",
    lastConnectedAt: "—",
  },
  {
    id: 4,
    tenantId: 2,
    channel: "whatsapp_evolution",
    instanceName: "umkm-madiun-01",
    phoneOrId: "+62 812-0000-0001",
    status: "connected",
    webhookUrl: "https://cs.example.com/api/webhooks/evolution",
    lastConnectedAt: "28 Des 2026, 17:45",
  },
];

export const SAMPLE_USERS: UserAccount[] = [
  {
    id: 1,
    tenantId: null,
    name: "Ilham (Platform Owner)",
    email: "ilham@smartcs.local",
    role: "super_admin",
    assignedInstance: "Semua Kanal",
    customSystemPrompt: "",
    isActive: true,
    lastLoginAt: "28 Des 2026, 21:50",
  },
  {
    id: 2,
    tenantId: 1,
    name: "Pak Anas (Allsound)",
    email: "anas@allsound.tw",
    role: "tenant_admin",
    assignedInstance: "allsound-main",
    customSystemPrompt:
      "Gunakan sapaan Kak atau Pak/Bu secara sopan. Prioritaskan info stok dan harga dalam NT$ sesuai API Allsound.",
    isActive: true,
    lastLoginAt: "28 Des 2026, 20:15",
  },
  {
    id: 3,
    tenantId: 1,
    name: "Nadia CS Taiwan",
    email: "nadia@kartuku.tw",
    role: "cs_agent",
    assignedInstance: "kartuku-line-tw",
    customSystemPrompt:
      "Fokus memandu pengguna baru Kartuku Taiwan dengan langkah bernomor 1-2-3 yang pendek dan mudah diikuti.",
    isActive: true,
    lastLoginAt: "28 Des 2026, 21:05",
  },
  {
    id: 4,
    tenantId: 2,
    name: "Admin Pilot Madiun",
    email: "umkm@madiun.demo",
    role: "tenant_admin",
    assignedInstance: "umkm-madiun-01",
    customSystemPrompt:
      "Sertakan keterangan berat bersih, level pedas, dan estimasi daya tahan kemasan ekspor.",
    isActive: true,
    lastLoginAt: "28 Des 2026, 17:40",
  },
];
