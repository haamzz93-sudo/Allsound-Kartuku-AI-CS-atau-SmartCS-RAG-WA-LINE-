<?php

declare(strict_types=1);

namespace App\Adapters;

/**
 * Kontrak adapter kanal pesan agar mesin RAG dan database tetap terpisah
 * dari penyedia kanal (Evolution API, WhatsApp Cloud API, LINE Messaging API).
 */
interface MessagingChannelInterface
{
    public function sendText(string $instanceOrChannel, string $recipientId, string $text): bool;

    public function sendImage(string $instanceOrChannel, string $recipientId, string $imageUrl, string $caption = ''): bool;

    public function sendTyping(string $instanceOrChannel, string $recipientId, int $durationMs = 2000): void;
}
