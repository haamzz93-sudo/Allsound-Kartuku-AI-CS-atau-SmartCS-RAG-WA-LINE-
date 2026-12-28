<?php

declare(strict_types=1);

namespace App\Adapters;

use Illuminate\Support\Facades\Http;

/**
 * Adapter untuk fase ekspansi kanal LINE Messenger di Taiwan (LINE Messaging API).
 */
class LineMessagingAdapter implements MessagingChannelInterface
{
    private const LINE_PUSH_ENDPOINT = 'https://api.line.me/v2/bot/message/push';

    public function __construct(
        private readonly string $channelAccessToken,
    ) {
    }

    public function sendText(string $instanceOrChannel, string $recipientId, string $text): bool
    {
        $response = Http::withToken($this->channelAccessToken)
            ->timeout(15)
            ->post(self::LINE_PUSH_ENDPOINT, [
                'to' => $recipientId,
                'messages' => [
                    ['type' => 'text', 'text' => $text],
                ],
            ]);

        return $response->successful();
    }

    public function sendImage(string $instanceOrChannel, string $recipientId, string $imageUrl, string $caption = ''): bool
    {
        $messages = [
            [
                'type' => 'image',
                'originalContentUrl' => $imageUrl,
                'previewImageUrl' => $imageUrl,
            ],
        ];

        if ($caption !== '') {
            $messages[] = ['type' => 'text', 'text' => $caption];
        }

        $response = Http::withToken($this->channelAccessToken)
            ->timeout(20)
            ->post(self::LINE_PUSH_ENDPOINT, [
                'to' => $recipientId,
                'messages' => $messages,
            ]);

        return $response->successful();
    }

    public function sendTyping(string $instanceOrChannel, string $recipientId, int $durationMs = 2000): void
    {
        // Opsional: gunakan LINE Loading Animation API (/v2/bot/chat/loading/start)
    }
}
