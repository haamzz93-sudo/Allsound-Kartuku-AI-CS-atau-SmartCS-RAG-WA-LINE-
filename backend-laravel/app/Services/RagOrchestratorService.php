<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Orkestrator RAG dengan aturan keras (deterministic guard):
 * - Produk tidak ditemukan -> SKIPPED_NOT_FOUND (tidak dibalas otomatis, masuk antrean admin)
 * - Produk ada tapi stok <= 0 -> SKIPPED_OUT_OF_STOCK (tidak dibalas otomatis, masuk antrean admin)
 * - Mode HUMAN_TAKEOVER -> SKIPPED_HUMAN_MODE
 */
class RagOrchestratorService
{
    /**
     * Evaluasi keputusan balasan berdasarkan hasil pencarian SKU / vektor dan stok live MySQL.
     *
     * @param array<string, mixed>|null $ragMatch
     * @return array{
     *   decision: 'REPLIED'|'SKIPPED_NOT_FOUND'|'SKIPPED_OUT_OF_STOCK'|'SKIPPED_HUMAN_MODE',
     *   reason: string,
     *   matched_sku: string|null,
     *   similarity: float|null,
     *   context: array<string, mixed>|null
     * }
     */
    public function evaluateProductGuard(
        int $tenantId,
        string $conversationMode,
        ?array $ragMatch,
        float $minSimilarity = 0.72,
    ): array {
        if ($conversationMode === 'HUMAN_TAKEOVER') {
            return [
                'decision' => 'SKIPPED_HUMAN_MODE',
                'reason' => 'Percakapan sedang ditangani manual oleh admin.',
                'matched_sku' => null,
                'similarity' => null,
                'context' => null,
            ];
        }

        if ($ragMatch === null) {
            return [
                'decision' => 'SKIPPED_NOT_FOUND',
                'reason' => 'Tidak ada produk atau panduan yang relevan.',
                'matched_sku' => null,
                'similarity' => null,
                'context' => null,
            ];
        }

        $score = (float) ($ragMatch['score'] ?? 0.0);
        $sku = $ragMatch['sku'] ?? null;

        if ($score < $minSimilarity && $sku === null) {
            return [
                'decision' => 'SKIPPED_NOT_FOUND',
                'reason' => sprintf('Skor kemiripan %.2f di bawah ambang %.2f.', $score, $minSimilarity),
                'matched_sku' => null,
                'similarity' => $score,
                'context' => null,
            ];
        }

        // Dokumen panduan/FAQ Kartuku Taiwan tidak memerlukan pengecekan stok.
        if (($ragMatch['type'] ?? 'product') === 'knowledge_doc') {
            return [
                'decision' => 'REPLIED',
                'reason' => 'Cocok dengan dokumen panduan RAG.',
                'matched_sku' => null,
                'similarity' => $score,
                'context' => $ragMatch,
            ];
        }

        // Cek stok & status aktif terbaru langsung ke MySQL (source of truth).
        $product = DB::table('products')
            ->where('tenant_id', $tenantId)
            ->where('sku', (string) $sku)
            ->first();

        if ($product === null || !(bool) $product->is_active) {
            return [
                'decision' => 'SKIPPED_NOT_FOUND',
                'reason' => "SKU {$sku} tidak ditemukan atau tidak aktif di MySQL.",
                'matched_sku' => (string) $sku,
                'similarity' => $score,
                'context' => null,
            ];
        }

        if ((int) $product->stock <= 0) {
            return [
                'decision' => 'SKIPPED_OUT_OF_STOCK',
                'reason' => "Stok SKU {$sku} habis (0). Dialihkan ke admin.",
                'matched_sku' => (string) $sku,
                'similarity' => $score,
                'context' => null,
            ];
        }

        return [
            'decision' => 'REPLIED',
            'reason' => "Produk {$sku} tersedia (stok: {$product->stock}).",
            'matched_sku' => (string) $sku,
            'similarity' => $score,
            'context' => (array) $product,
        ];
    }
}
