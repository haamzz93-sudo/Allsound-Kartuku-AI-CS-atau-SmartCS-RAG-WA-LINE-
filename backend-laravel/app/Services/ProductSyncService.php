<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Sinkronisasi data produk & stok langsung dari API mitra Taiwan (IP whitelist VPS).
 * Menggunakan delta hash sehingga hanya produk yang deskripsi/namanya berubah
 * yang perlu di-re-embed ke Qdrant.
 */
class ProductSyncService
{
    public function __construct(
        private readonly string $partnerBaseUrl,
        private readonly string $partnerApiKey,
    ) {
    }

    /**
     * @return array{fetched: int, updated: int}
     */
    public function syncCatalog(int $tenantId, bool $stockOnly = false): array
    {
        $endpoint = $stockOnly ? '/products/stock' : '/products';
        $response = Http::withHeaders([
            'X-API-Key' => $this->partnerApiKey,
            'Accept' => 'application/json',
        ])
            ->timeout(30)
            ->get(rtrim($this->partnerBaseUrl, '/') . $endpoint);

        if (!$response->successful()) {
            DB::table('product_sync_logs')->insert([
                'tenant_id' => $tenantId,
                'sync_type' => $stockOnly ? 'stock_only' : 'full',
                'status' => 'failed',
                'error_message' => 'HTTP ' . $response->status() . ': ' . mb_substr($response->body(), 0, 500),
                'finished_at' => now(),
            ]);

            return ['fetched' => 0, 'updated' => 0];
        }

        $items = $response->json('data') ?? [];
        $updated = 0;

        foreach ($items as $item) {
            $sku = (string) ($item['sku'] ?? '');
            if ($sku === '') {
                continue;
            }

            if ($stockOnly) {
                $affected = DB::table('products')
                    ->where('tenant_id', $tenantId)
                    ->where('sku', $sku)
                    ->update([
                        'stock' => (int) ($item['stock'] ?? 0),
                        'last_synced_at' => now(),
                        'updated_at' => now(),
                    ]);
                $updated += $affected;
                continue;
            }

            $name = (string) ($item['name'] ?? '');
            $nameZh = isset($item['name_zh']) ? (string) $item['name_zh'] : null;
            $description = isset($item['description']) ? (string) $item['description'] : null;
            $hash = hash('sha256', implode('|', [$sku, $name, $nameZh ?? '', $description ?? '']));

            DB::table('products')->updateOrInsert(
                ['tenant_id' => $tenantId, 'sku' => $sku],
                [
                    'name' => $name,
                    'name_zh' => $nameZh,
                    'category' => $item['category'] ?? null,
                    'description' => $description,
                    'price_twd' => $item['price_twd'] ?? null,
                    'price_idr' => $item['price_idr'] ?? null,
                    'stock' => (int) ($item['stock'] ?? 0),
                    'is_active' => (int) ($item['is_active'] ?? 1),
                    'content_hash' => $hash,
                    'last_synced_at' => now(),
                    'updated_at' => now(),
                ]
            );
            $updated++;
        }

        DB::table('product_sync_logs')->insert([
            'tenant_id' => $tenantId,
            'sync_type' => $stockOnly ? 'stock_only' : 'full',
            'status' => 'success',
            'fetched_count' => count($items),
            'updated_count' => $updated,
            'finished_at' => now(),
        ]);

        return ['fetched' => count($items), 'updated' => $updated];
    }
}
