<?php

declare(strict_types=1);

namespace App\Adapters;

use Illuminate\Support\Facades\Http;

/**
 * Adapter resmi Meta WhatsApp Business Cloud API untuk migrasi skala SaaS.
 */
class WhatsAppCloudAdapter implements MessagingChannelInterface
{
    public function __construct(
        private readonly string $phoneNumberId,
        private readonly string $accessToken,
        private readonly string $apiVersion = 'v22.0',
    ) {
    }

    public function sendText(string $instanceOrChannel, string $recipientId, string $text): bool
    {
        $url = "https://graph.facebook.com/{$this->apiVersion}/{$this->phoneNumberId}/messages";
        $response = Http::withToken($this->accessToken)
            ->timeout(15)
            ->post($url, [
                'messaging_product' => 'whatsapp',
                'to' => $recipientId,
                'type' => 'text',
                'text' => ['body' => $text],
            ]);

        return $response->successful();
    }

    public function sendImage(string $instanceOrChannel, string $recipientId, string $imageUrl, string $caption = ''): bool
    {
        $url = "https://graph.facebook.com/{$this->apiVersion}/{$this->phoneNumberId}/messages";
        $response = Http::withToken($this->accessToken)
            ->timeout(20)
            ->post($url, [
                'messaging_product' => 'whatsapp',
                'to' => $recipientId,
                'type' => 'image',
                'image' => [
                    'link' => $imageUrl,
                    'caption' => $caption,
                ],
            ]);

        return $response->successful();
    }

    public function sendTyping(string $instanceOrChannel, string $recipientId, int $durationMs = 2000): void
    {
        // Meta Cloud API tidak mewajibkan simulasi typing indicator.
    }
}
