<?php

declare(strict_types=1);

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| SmartCS RAG API Routes
|--------------------------------------------------------------------------
| Endpoint webhook lintas kanal (Evolution API, WA Cloud API, LINE)
| serta REST API untuk dashboard Next.js bergaya WA Web.
*/

Route::get('/health', fn () => response()->json([
    'status' => 'ok',
    'service' => 'smartcs-rag-backend',
    'timestamp' => now()->toIso8601String(),
]));

// --- Webhook Inbound Kanal Pesan ---
Route::post('/webhooks/evolution', function (Request $request) {
    // Validasi webhook secret header sebelum memproses event `messages.upsert` / `fromMe`.
    $expected = config('smartcs.webhook_secret');
    if (!empty($expected) && $request->header('X-Webhook-Secret') !== $expected) {
        return response()->json(['error' => 'Unauthorized webhook'], 401);
    }

    // TODO: Dispatch job ke Redis queue untuk debounce 2-4 detik & evaluasi RagOrchestratorService.
    return response()->json(['accepted' => true]);
});

Route::post('/webhooks/line', function (Request $request) {
    // TODO: Verifikasi X-Line-Signature (HMAC-SHA256) dengan LINE_CHANNEL_SECRET.
    return response()->json(['accepted' => true]);
});

Route::get('/webhooks/whatsapp-cloud', function (Request $request) {
    if ($request->query('hub_verify_token') === config('smartcs.wa_cloud.verify_token')) {
        return response($request->query('hub_challenge'), 200);
    }
    return response('Forbidden', 403);
});

Route::post('/webhooks/whatsapp-cloud', function (Request $request) {
    // TODO: Dispatch payload resmi Meta Cloud API ke job yang sama.
    return response()->json(['accepted' => true]);
});

// --- Dashboard Admin API (Dilindungi Auth di Produksi) ---
Route::prefix('v1')->group(function () {
    Route::get('/conversations', fn () => response()->json(['data' => []]));
    Route::post('/conversations/{id}/mode', fn (Request $request, int $id) => response()->json([
        'conversation_id' => $id,
        'mode' => $request->input('mode', 'HUMAN_TAKEOVER'),
    ]));
    Route::post('/conversations/{id}/messages', fn (Request $request, int $id) => response()->json([
        'conversation_id' => $id,
        'status' => 'queued',
    ]));
    Route::get('/products', fn () => response()->json(['data' => []]));
    Route::post('/products/sync', fn () => response()->json(['status' => 'queued']));
    Route::get('/settings/prompt', fn () => response()->json(['data' => null]));
    Route::put('/settings/prompt', fn (Request $request) => response()->json(['updated' => true]));
    Route::get('/channels', fn () => response()->json(['data' => []]));

    // --- CRUD Akun & Role (RBAC SaaS: super_admin, tenant_admin, cs_agent) ---
    Route::get('/users', fn (Request $request) => response()->json([
        'data' => [],
        'tenant_id' => $request->query('tenant_id'),
    ]));
    Route::post('/users', fn (Request $request) => response()->json([
        'created' => true,
        'role' => $request->input('role', 'cs_agent'),
        'tenant_id' => $request->input('tenant_id'),
    ], 201));
    Route::put('/users/{id}', fn (Request $request, int $id) => response()->json([
        'id' => $id,
        'updated' => true,
        'custom_system_prompt' => $request->input('custom_system_prompt'),
    ]));
    Route::delete('/users/{id}', fn (int $id) => response()->json([
        'id' => $id,
        'deleted' => true,
    ]));
});
