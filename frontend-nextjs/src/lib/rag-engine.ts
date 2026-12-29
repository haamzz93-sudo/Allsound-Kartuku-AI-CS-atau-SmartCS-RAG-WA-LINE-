import type { BotDecision, Product, StyleExample, Tenant } from "./types";

interface KnowledgeDoc {
  id: string;
  tenantId: number;
  title: string;
  keywords: string[];
  content: string;
}

const KNOWLEDGE_DOCS: KnowledgeDoc[] = [
  {
    id: "kt-guide-gopay",
    tenantId: 1,
    title: "Cara Bayar GoPay / Shopee / Tokopedia via Kartuku Taiwan",
    keywords: [
      "kartuku",
      "gopay",
      "gofood",
      "shopee",
      "shopeepay",
      "tokopedia",
      "pulsa",
      "topup",
      "top-up",
      "cara pakai",
      "twd",
      "dolar taiwan",
      "indo",
    ],
    content:
      "Kartuku Taiwan membantu WNI/PMI di Taiwan membayar layanan Indonesia (GoPay, GoFood, Shopee/ShopeePay, Tokopedia, dan pulsa) menggunakan dolar Taiwan (TWD) tanpa perlu menginstal aplikasi tambahan. Langkahnya: (1) Pilih layanan yang diinginkan, (2) Masukkan nomor tujuan Indonesia dan nominal, (3) Bayar dengan TWD sesuai instruksi/QR pembayaran. Jika mengalami kendala transaksi, admin akan membantu pengecekan manual.",
  },
  {
    id: "mdn-guide-export",
    tenantId: 2,
    title: "Informasi Pengiriman & Ketahanan Kemasan Pilot UMKM Madiun",
    keywords: ["kirim", "pengiriman", "tahan", "expired", "kemasan", "pedas", "madiun", "taiwan"],
    content:
      "Produk UMKM Kabupaten Madiun pada program pilot ini dikemas khusus untuk pengiriman ke Taiwan. Untuk detail berat bersih, level pedas, dan ketersediaan stok terbaru, rujuk data katalog produk terverifikasi.",
  },
];

export interface RagResult {
  decision: BotDecision;
  replyText: string | null;
  matchedSku: string | null;
  similarityScore: number | null;
  reason: string;
  usedGemini: boolean;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function matchProduct(
  query: string,
  products: Product[]
): { product: Product; score: number } | null {
  const lower = query.toLowerCase();

  // 1. Exact SKU match gets highest priority
  for (const p of products) {
    if (lower.includes(p.sku.toLowerCase())) {
      return { product: p, score: 0.96 };
    }
  }

  // 2. Hybrid token overlap across Indonesian name, Mandarin name, category
  const qTokens = tokenize(query);
  let best: { product: Product; score: number } | null = null;

  for (const p of products) {
    const haystack = `${p.sku} ${p.name} ${p.nameZh} ${p.category}`.toLowerCase();
    const hTokens = new Set(tokenize(haystack));
    if (qTokens.length === 0) continue;

    let hits = 0;
    for (const t of qTokens) {
      if (hTokens.has(t) || haystack.includes(t)) {
        hits++;
      }
    }

    if (hits > 0) {
      const score = Math.min(0.92, 0.52 + (hits / Math.min(qTokens.length, 4)) * 0.4);
      if (!best || score > best.score) {
        best = { product: p, score: Number(score.toFixed(2)) };
      }
    }
  }

  return best;
}

function matchKnowledgeDoc(
  query: string,
  tenantId: number
): { doc: KnowledgeDoc; score: number } | null {
  const lower = query.toLowerCase();
  let best: { doc: KnowledgeDoc; score: number } | null = null;

  for (const doc of KNOWLEDGE_DOCS) {
    if (doc.tenantId !== tenantId) continue;
    let hits = 0;
    for (const kw of doc.keywords) {
      if (lower.includes(kw)) hits++;
    }
    if (hits > 0) {
      const score = Math.min(0.9, 0.65 + hits * 0.08);
      if (!best || score > best.score) {
        best = { doc, score: Number(score.toFixed(2)) };
      }
    }
  }

  return best;
}

const LANG_LABELS: Record<string, string> = {
  id: "Indonesia",
  jv: "Jawa",
  "zh-TW": "Mandarin Taiwan",
  mix: "Campuran",
};

async function generateWithGemini(
  systemPrompt: string,
  verifiedContext: string,
  fallbackText: string,
  userMessage: string,
  styleExamples: StyleExample[] = []
): Promise<{ text: string; usedGemini: boolean; note?: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const preferredModel =
    process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-flash-lite-latest";

  if (!apiKey || apiKey.includes("CHANGE_ME")) {
    return {
      text: fallbackText,
      usedGemini: false,
      note: "GEMINI_API_KEY belum diisi",
    };
  }

  // Multi-model AI chain agar tidak jatuh ke template statis saat satu model 429/503
  const candidateModels = Array.from(
    new Set([
      preferredModel,
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash-lite",
    ])
  );

  const examplesBlock =
    styleExamples.length > 0
      ? `\n\nCONTOH GAYA BAHASA ADMIN ASLI (tiru sapaan, nada, dan bahasa pelanggan):\n${styleExamples
          .slice(0, 8)
          .map(
            (ex) =>
              `- [${LANG_LABELS[ex.languageTag] ?? ex.languageTag}] Pelanggan: "${ex.customerMessage}" -> Admin: "${ex.adminReply}"`
          )
          .join("\n")}`
      : "";

  let lastNote = "Koneksi Gemini gagal";

  for (const model of candidateModels) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          system_instruction: {
            parts: [
              {
                text: `${systemPrompt}${examplesBlock}\n\nATURAN KERAS:\n- Gunakan HANYA fakta dari bagian DATA TERVERIFIKASI di bawah.\n- Jangan pernah mengarang harga, kurs, atau stok.\n- Ikuti bahasa pelanggan (Indonesia santai, Jawa, Mandarin Taiwan/Traditional Chinese, atau campuran) seperti contoh admin asli.\n- Jawab singkat, santai, ramah, seperti admin toko manusia (maksimal 3 kalimat, jangan terdengar kaku seperti robot).`,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `DATA TERVERIFIKASI:\n${verifiedContext}\n\nPERTANYAAN PELANGGAN:\n${userMessage}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 320,
          },
        }),
      });

      if (!res.ok) {
        lastNote = `${model} HTTP ${res.status}`;
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!reply) {
        lastNote = `${model} kosong`;
        continue;
      }
      return { text: reply, usedGemini: true, note: model };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "TimeoutError";
      lastNote = isTimeout ? `${model} timeout (>10s)` : `${model} gagal`;
    }
  }

  return {
    text: fallbackText,
    usedGemini: false,
    note: lastNote,
  };
}

/**
 * Transkripsi Voice Note WhatsApp / LINE langsung memakai Gemini multimodal audio.
 * Mendukung Bahasa Indonesia, Bahasa Jawa, Mandarin Taiwan, dan campuran.
 */
export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType = "audio/ogg"
): Promise<{ transcript: string | null; modelUsed: string | null }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.includes("CHANGE_ME") || !audioBase64) {
    return { transcript: null, modelUsed: null };
  }

  const preferredModel =
    process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-flash-lite-latest";
  const candidateModels = Array.from(
    new Set([
      preferredModel,
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite",
    ])
  );
  const cleanMime = mimeType.split(";")[0].trim() || "audio/ogg";

  for (const model of candidateModels) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inline_data: {
                    mime_type: cleanMime,
                    data: audioBase64,
                  },
                },
                {
                  text: "Transkripsikan pesan suara pelanggan ini secara akurat apa adanya (bisa Bahasa Indonesia, Jawa, Mandarin Taiwan, atau campuran). Tulis HANYA teks transkripnya tanpa penjelasan tambahan.",
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 256,
          },
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const transcript = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (transcript) {
        return { transcript, modelUsed: model };
      }
    } catch {
      // Coba model berikutnya
    }
  }

  return { transcript: null, modelUsed: null };
}

export async function runRagPipeline(params: {
  tenant: Tenant;
  systemPromptOverride?: string;
  conversationMode: string;
  products: Product[];
  messageText: string;
  lastMatchedSku?: string | null;
  styleExamples?: StyleExample[];
}): Promise<RagResult> {
  const {
    tenant,
    systemPromptOverride,
    conversationMode,
    products,
    messageText,
    lastMatchedSku,
    styleExamples = [],
  } = params;

  // 1. Respect human takeover strictly
  if (conversationMode === "HUMAN_TAKEOVER") {
    return {
      decision: "SKIPPED_HUMAN_MODE",
      replyText: null,
      matchedSku: null,
      similarityScore: null,
      reason: "Percakapan sedang ditangani manual oleh admin. Bot dijeda.",
      usedGemini: false,
    };
  }

  let productHit = matchProduct(messageText, products);
  const docHit = matchKnowledgeDoc(messageText, tenant.id);
  const isHowToQuery =
    /\b(cara|gimana|bagaimana|langkah|panduan|tutorial|pakai|bayar)\b/i.test(
      messageText
    );

  // Follow-up context: jika customer hanya bertanya "ready?", "stok?", "harga?",
  // gunakan SKU terakhir yang dibahas pada percakapan ini.
  const isFollowUp =
    /(ready|stok|stock|harga|berapa|masih|ada|tersedia|pesan|beli|order)/i.test(
      messageText
    );
  if (!productHit && !docHit && isFollowUp && lastMatchedSku) {
    const prev = products.find((p) => p.sku === lastMatchedSku);
    if (prev) {
      productHit = { product: prev, score: 0.85 };
    }
  }

  // 2. Prioritize knowledge doc for how-to/guide questions; otherwise product match
  const preferDoc = Boolean(docHit && isHowToQuery && docHit.score >= tenant.minSimilarity);
  if (!preferDoc && productHit && (!docHit || productHit.score >= docHit.score)) {
    const { product, score } = productHit;

    if (score < tenant.minSimilarity) {
      return {
        decision: "SKIPPED_NOT_FOUND",
        replyText: null,
        matchedSku: null,
        similarityScore: score,
        reason: `Skor kemiripan ${score.toFixed(2)} di bawah ambang ${tenant.minSimilarity.toFixed(2)}.`,
        usedGemini: false,
      };
    }

    if (!product.isActive) {
      return {
        decision: "SKIPPED_NOT_FOUND",
        replyText: null,
        matchedSku: product.sku,
        similarityScore: score,
        reason: `Produk ${product.sku} tidak aktif di database.`,
        usedGemini: false,
      };
    }

    // Strict stock guard: stock <= 0 MUST skip auto-reply
    if (tenant.skipWhenOutOfStock && product.stock <= 0) {
      return {
        decision: "SKIPPED_OUT_OF_STOCK",
        replyText: null,
        matchedSku: product.sku,
        similarityScore: score,
        reason: `Stok SKU ${product.sku} habis (0). Bot tidak membalas otomatis dan mengalihkan ke admin.`,
        usedGemini: false,
      };
    }

    const verifiedContext = [
      `SKU: ${product.sku}`,
      `Nama Produk: ${product.name} (${product.nameZh})`,
      `Kategori: ${product.category}`,
      `Harga: NT$ ${product.priceTwd}`,
      `Stok Tersedia: ${product.stock} unit`,
    ].join("\n");

    const fallbackText = `Ready Kak! Untuk ${product.name} (${product.sku}) sekarang masih ada ${product.stock} unit, harganya NT$ ${product.priceTwd}. Kalau mau pesan atau tanya detail lain, langsung kabari aja ya.`;

    const promptToUse = systemPromptOverride?.trim() || tenant.systemPrompt;
    const generated = await generateWithGemini(
      promptToUse,
      verifiedContext,
      fallbackText,
      messageText,
      styleExamples
    );

    return {
      decision: "REPLIED",
      replyText: generated.text,
      matchedSku: product.sku,
      similarityScore: score,
      reason: `SKU ${product.sku} tersedia (stok: ${product.stock})${
        generated.usedGemini
          ? ` · dirangkai oleh ${generated.note ?? "Gemini"}.`
          : ` · fallback fakta DB (${generated.note ?? "tanpa Gemini"}).`
      }`,
      usedGemini: generated.usedGemini,
    };
  }

  // 3. Knowledge doc fallback (Kartuku Taiwan guide / FAQ)
  if (docHit && docHit.score >= tenant.minSimilarity) {
    const promptToUse = systemPromptOverride?.trim() || tenant.systemPrompt;
    const generated = await generateWithGemini(
      promptToUse,
      `${docHit.doc.title}\n${docHit.doc.content}`,
      docHit.doc.content,
      messageText,
      styleExamples
    );
    return {
      decision: "REPLIED",
      replyText: generated.text,
      matchedSku: null,
      similarityScore: docHit.score,
      reason: `Cocok dengan panduan RAG: ${docHit.doc.title}${
        generated.usedGemini
          ? ` · dirangkai oleh ${generated.note ?? "Gemini"}.`
          : ` · fallback dokumen (${generated.note ?? "tanpa Gemini"}).`
      }`,
      usedGemini: generated.usedGemini,
    };
  }

  // 4. Nothing matched -> SKIP (do NOT hallucinate!)
  return {
    decision: "SKIPPED_NOT_FOUND",
    replyText: null,
    matchedSku: null,
    similarityScore: productHit?.score ?? docHit?.score ?? null,
    reason:
      "Tidak ada produk aktif atau panduan RAG yang relevan di atas ambang kemiripan. Dialihkan ke admin.",
    usedGemini: false,
  };
}
