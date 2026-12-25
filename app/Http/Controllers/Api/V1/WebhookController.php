<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

final class WebhookController extends Controller
{
    public function payment(Request $request, string $provider)
    {
        $payload = $request->all();
        $eventId = (string) ($payload['id'] ?? $payload['event_id'] ?? '');
        $signature = (string) $request->header('X-Webhook-Signature', '');
        $secret = (string) config('services.payment_webhooks.secret');

        if ($secret === '' || $eventId === '' || ! hash_equals(
            hash_hmac('sha256', $request->getContent(), $secret),
            $signature
        )) {
            return response()->json(['message' => 'Invalid webhook signature.'], 401);
        }

        $event = DB::table('webhook_events')->where([
            'provider' => $provider,
            'event_id' => $eventId,
        ])->first();
        if ($event?->status === 'processed') {
            return response()->json(['received' => true]);
        }

        $eventId = Str::limit($eventId, 191, '');
        DB::table('webhook_events')->updateOrInsert(
            ['provider' => $provider, 'event_id' => $eventId],
            [
                'event_type' => $payload['type'] ?? null,
                'status' => 'received',
                'payload' => json_encode($payload, JSON_THROW_ON_ERROR),
                'updated_at' => now(),
                'created_at' => $event?->created_at ?? now(),
            ]
        );

        try {
            $payment = Payment::query()
                ->where('provider', $provider)
                ->when(isset($payload['payment_id']), fn ($query) => $query->whereKey((int) $payload['payment_id']))
                ->when(! isset($payload['payment_id']) && isset($payload['order_number']), fn ($query) => $query->whereHas(
                    'order',
                    fn ($orderQuery) => $orderQuery->where('order_number', $payload['order_number'])
                ))
                ->firstOrFail();

            $status = (string) ($payload['status'] ?? Payment::STATUS_FAILED);
            $paid = $status === Payment::STATUS_PAID || $status === 'succeeded';
            DB::transaction(function () use ($payment, $paid, $payload): void {
                $payment->update([
                    'status' => $paid ? Payment::STATUS_PAID : Payment::STATUS_FAILED,
                    'provider_reference' => $payload['reference'] ?? $payment->provider_reference,
                    'paid_at' => $paid ? now() : null,
                    'raw_response_json' => $payload,
                ]);
                if ($paid) {
                    $payment->order()->update([
                        'payment_status' => Order::PAYMENT_STATUS_PAID,
                    ]);
                }
            });

            DB::table('webhook_events')->where(['provider' => $provider, 'event_id' => $eventId])->update([
                'status' => 'processed',
                'processed_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $exception) {
            Log::error('Payment webhook processing failed.', [
                'provider' => $provider,
                'event_id' => $eventId,
                'exception' => $exception,
            ]);
            DB::table('webhook_events')->where(['provider' => $provider, 'event_id' => $eventId])->update([
                'status' => 'failed',
                'error' => $exception->getMessage(),
                'updated_at' => now(),
            ]);

            return response()->json(['message' => 'Webhook processing failed.'], 500);
        }

        return response()->json(['received' => true]);
    }
}
