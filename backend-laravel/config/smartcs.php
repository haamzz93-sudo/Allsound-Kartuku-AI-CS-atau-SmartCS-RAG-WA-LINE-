<?php

return [
    'qdrant' => [
        'url' => env('QDRANT_URL', 'http://qdrant:6333'),
        'collection' => env('QDRANT_COLLECTION', 'smartcs_products'),
        'api_key' => env('QDRANT_API_KEY'),
    ],
    'gemini' => [
        'api_key' => env('GEMINI_API_KEY'),
        'chat_model' => env('GEMINI_CHAT_MODEL', 'gemini-2.5-flash'),
        'embedding_model' => env('GEMINI_EMBEDDING_MODEL', 'gemini-embedding-001'),
    ],
    'rag' => [
        'min_similarity' => (float) env('RAG_MIN_SIMILARITY', 0.72),
        'reply_delay_ms' => (int) env('RAG_REPLY_DELAY_MS', 2500),
    ],
    'evolution' => [
        'url' => env('EVOLUTION_API_URL', 'http://evolution-api:8080'),
        'api_key' => env('EVOLUTION_API_KEY'),
        'default_instance' => env('EVOLUTION_INSTANCE_DEFAULT', 'allsound-main'),
    ],
    'wa_cloud' => [
        'phone_number_id' => env('WA_CLOUD_PHONE_NUMBER_ID'),
        'access_token' => env('WA_CLOUD_ACCESS_TOKEN'),
        'verify_token' => env('WA_CLOUD_VERIFY_TOKEN'),
    ],
    'line' => [
        'channel_access_token' => env('LINE_CHANNEL_ACCESS_TOKEN'),
        'channel_secret' => env('LINE_CHANNEL_SECRET'),
    ],
    'partner_api' => [
        'base_url' => env('PARTNER_API_BASE_URL'),
        'api_key' => env('PARTNER_API_KEY'),
    ],
    'webhook_secret' => env('WEBHOOK_SECRET'),
];
