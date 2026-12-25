<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

final class ProductionHardeningTest extends TestCase
{
    use CreatesTestData;

    public function test_duplicate_order_with_same_idempotency_key_returns_same_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);
        $payload = [
            'customer_name' => 'Idempotent Guest',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ];

        $first = $this->withHeader('Idempotency-Key', 'order-key-1')
            ->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", $payload);
        $second = $this->withHeader('Idempotency-Key', 'order-key-1')
            ->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", $payload);

        $first->assertCreated();
        $second->assertCreated()->assertJsonPath('data.order_number', $first->json('data.order_number'));
        $this->assertSame(1, Order::query()->where('restaurant_id', $restaurant->id)->count());
    }

    public function test_signed_payment_webhook_marks_payment_paid(): void
    {
        config(['services.payment_webhooks.secret' => 'webhook-secret']);
        $restaurant = $this->createRestaurant();
        $order = $this->createOrder($restaurant);
        $payment = Payment::query()->create([
            'restaurant_id' => $restaurant->id,
            'order_id' => $order->id,
            'provider' => 'bank',
            'amount' => $order->total,
            'currency' => $restaurant->currency,
            'status' => Payment::STATUS_PENDING,
        ]);
        $payload = [
            'id' => 'evt-1',
            'status' => 'succeeded',
            'payment_id' => $payment->id,
            'reference' => 'bank-ref-1',
        ];
        $body = json_encode($payload, JSON_THROW_ON_ERROR);

        $response = $this->withHeaders([
            'Content-Type' => 'application/json',
            'X-Webhook-Signature' => hash_hmac('sha256', $body, 'webhook-secret'),
        ])->postJson('/api/v1/webhooks/payments/bank', $payload);

        $response->assertOk();
        $this->assertSame(Payment::STATUS_PAID, $payment->refresh()->status);
        $this->assertSame(Order::PAYMENT_STATUS_PAID, $order->refresh()->payment_status);
        $this->assertSame('processed', DB::table('webhook_events')->value('status'));
    }

    public function test_health_endpoint_reports_up(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'up');
    }
}
