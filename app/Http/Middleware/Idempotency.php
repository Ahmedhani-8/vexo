<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final class Idempotency
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->method(), ['POST', 'PUT', 'PATCH'], true)) {
            return $next($request);
        }

        $key = $request->header('Idempotency-Key');
        if (! is_string($key) || $key === '' || strlen($key) > 128) {
            return $next($request);
        }

        $requestBody = $request->isJson()
            ? $request->getContent()
            : json_encode($request->except(array_keys($request->allFiles())), JSON_THROW_ON_ERROR);
        $hash = hash('sha256', $request->method().'|'.$request->path().'|'.$requestBody);
        $existing = DB::table('idempotency_keys')
            ->where('key', $key)
            ->where('expires_at', '>', now())
            ->first();

        if ($existing !== null) {
            if ($existing->request_hash !== $hash) {
                return response()->json(['message' => 'The idempotency key was already used for a different request.'], 422);
            }

            if ($existing->response_status !== null) {
                return response($existing->response_body, $existing->response_status)
                    ->withHeaders(json_decode((string) $existing->response_headers, true) ?: []);
            }

            return response()->json(['message' => 'The request is already being processed.'], 409);
        }

        $inserted = DB::table('idempotency_keys')->insertOrIgnore([
            'key' => $key,
            'request_hash' => $hash,
            'expires_at' => now()->addHours((int) config('services.idempotency.ttl_hours', 24)),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        if ($inserted === 0) {
            $existing = DB::table('idempotency_keys')->where('key', $key)->first();
            if ($existing?->request_hash !== $hash) {
                return response()->json(['message' => 'The idempotency key was already used for a different request.'], 422);
            }
            if ($existing?->response_status !== null) {
                return response($existing->response_body, $existing->response_status)
                    ->withHeaders(json_decode((string) $existing->response_headers, true) ?: []);
            }

            return response()->json(['message' => 'The request is already being processed.'], 409);
        }

        $response = $next($request);
        DB::table('idempotency_keys')
            ->where('key', $key)
            ->update([
                'response_status' => $response->getStatusCode(),
                'response_headers' => json_encode([
                    'Content-Type' => $response->headers->get('Content-Type', 'application/json'),
                ], JSON_THROW_ON_ERROR),
                'response_body' => $response->getContent(),
                'updated_at' => now(),
            ]);

        return $response;
    }
}
