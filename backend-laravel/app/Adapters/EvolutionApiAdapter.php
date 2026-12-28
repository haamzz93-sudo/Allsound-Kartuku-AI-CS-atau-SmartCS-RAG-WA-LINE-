<?php

declare(strict_types=1);

namespace App\Adapters;

use Illuminate\Support\Facades\Http;

class EvolutionApiAdapter implements MessagingChannelInterface
{
    public function __construct(
        private readonly string $baseUrl,
        private readonly string $apiKey,
    ) {
    }

    public function sendText(string $instanceOrChannel, string $recipientId, string $text): bool
    {
        $response = Http::withHeaders(['apikey' => $this->apiKey])
            ->timeout(15)
            ->post(rtrim($this->baseUrl, '/') . "/message/sendText/{$instanceOrChannel}", [
                'number' => $recipientId,
                'text' => $text,
            ]);

        return $response->successful();
    }

    public function sendImage(string $instanceOrChannel, string $recipientId, string $imageUrl, string $caption = ''): bool
    {
        $response = Http::withHeaders(['apikey' => $this->apiKey])
            ->timeout(20)
            ->post(rtrim($this->baseUrl, '/') . "/message/sendMedia/{$instanceOrChannel}", [
                'number' => $recipientId,
                'mediatype' => 'image',
                'media' => $imageUrl,
                'caption' => $caption,
            ]);

        return $response->successful();
    }

    public function sendTyping(string $instanceOrChannel, string $recipientId, int $durationMs = 2000): void
    {
        Http::withHeaders(['apikey' => $this->apiKey])
            ->timeout(5)
            ->post(rtrim($this->baseUrl, '/') . "/chat/sendPresence/{$instanceOrChannel}", [
                'number' => $recipientId,
                'presence' => 'composing',
                'delay' => $durationMs,
            ]);
    }
}
