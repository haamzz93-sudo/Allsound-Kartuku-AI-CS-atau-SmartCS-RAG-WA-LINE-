<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;

class QdrantService
{
    public function __construct(
        private readonly string $baseUrl,
        private readonly string $collection,
        private readonly ?string $apiKey = null,
    ) {
    }

    /**
     * Cari vektor terdekat dengan isolasi tenant_id wajib agar data antar toko tidak bocor.
     *
     * @param array<int, float> $vector
     * @return array<int, array<string, mixed>>
     */
    public function search(int $tenantId, array $vector, int $limit = 5, float $scoreThreshold = 0.72): array
    {
        $request = Http::timeout(10);
        if (!empty($this->apiKey)) {
            $request = $request->withHeaders(['api-key' => $this->apiKey]);
        }

        $response = $request->post(
            rtrim($this->baseUrl, '/') . "/collections/{$this->collection}/points/search",
            [
                'vector' => $vector,
                'limit' => $limit,
                'score_threshold' => $scoreThreshold,
                'with_payload' => true,
                'filter' => [
                    'must' => [
                        ['key' => 'tenant_id', 'match' => ['value' => $tenantId]],
                    ],
                ],
            ]
        );

        return $response->successful() ? ($response->json('result') ?? []) : [];
    }

    /**
     * @param array<int, float> $vector
     * @param array<string, mixed> $payload
     */
    public function upsertPoint(string|int $pointId, array $vector, array $payload): bool
    {
        $request = Http::timeout(15);
        if (!empty($this->apiKey)) {
            $request = $request->withHeaders(['api-key' => $this->apiKey]);
        }

        $response = $request->put(
            rtrim($this->baseUrl, '/') . "/collections/{$this->collection}/points?wait=true",
            [
                'points' => [
                    [
                        'id' => $pointId,
                        'vector' => $vector,
                        'payload' => $payload,
                    ],
                ],
            ]
        );

        return $response->successful();
    }
}
