<?php

declare(strict_types=1);

namespace Tests\Feature\Payment;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class PaymentTest extends TestCase
{
    use CreatesTestData;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withHeader('X-Order-Access-Token', $this->orderAccessToken());
    }

    public function test_manual_transfer_submission_stores_receipt_for_dine_in_order(): void
    {
        Storage::fake('local');
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())->post(
            "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/manual-payment",
            [
                'payment_method' => 'transfer',
                'account_name' => 'Customer Account',
                'payment_phone' => '0591234567',
                'receipt' => UploadedFile::fake()->image('receipt.png'),
            ]
        );

        $response->assertStatus(201);
        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'payment_method' => 'transfer',
        ]);
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'manual_transfer',
            'status' => Payment::STATUS_PENDING,
        ]);
        $payment = Payment::query()->where('order_id', $order->id)->where('provider', 'manual_transfer')->firstOrFail();
        Storage::disk('local')->assertExists($payment->raw_response_json['receipt_path']);
    }

    public function test_cashier_payment_is_rejected_for_takeaway_orders(): void
    {
        $restaurant = $this->createRestaurant();
        $order = $this->createOrder($restaurant, null, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'table_id' => null,
        ]);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())->postJson(
            "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/manual-payment",
            ['payment_method' => 'cashier']
        );

        $response->assertStatus(422)
            ->assertJsonValidationErrors('payment_method');
    }

    private function paymentUrl(Restaurant $restaurant, Order $order, string $provider = 'mock'): string
    {
        return "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/payments/{$provider}/initialize";
    }

    private function confirmUrl(Restaurant $restaurant, Order $order, string $provider = 'mock'): string
    {
        return "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/payments/{$provider}/confirm";
    }

    public function test_initialize_creates_pending_payment_record(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->postJson($this->paymentUrl($restaurant, $order));

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'data' => ['id', 'status', 'amount', 'provider'],
            ]);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'restaurant_id' => $restaurant->id,
            'provider' => 'mock',
            'status' => Payment::STATUS_PENDING,
        ]);
    }

    public function test_initialize_rejects_cancelled_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_CANCELLED,
        ]);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->postJson($this->paymentUrl($restaurant, $order));

        $response->assertStatus(409)
            ->assertJson(['message' => 'Cannot initialize payment for a cancelled order.']);

        $this->assertDatabaseMissing('payments', ['order_id' => $order->id]);
    }

    public function test_initialize_rejects_already_paid_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PAID,
        ]);

        $response = $this->postJson($this->paymentUrl($restaurant, $order));

        $response->assertStatus(409)
            ->assertJson(['message' => 'Order is already paid.']);
    }

    public function test_confirm_updates_payment_status_to_paid(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table);
        $this->createPayment($order, ['status' => Payment::STATUS_PENDING]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(200)
            ->assertJson(['message' => 'Payment confirmed.']);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => Payment::STATUS_PAID,
        ]);
    }

    public function test_confirm_updates_order_payment_status(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
        ]);
        $this->createPayment($order, ['status' => Payment::STATUS_PENDING]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(200);

        $order->refresh();
        $this->assertEquals(Order::PAYMENT_STATUS_PAID, $order->payment_status);
    }

    public function test_confirm_does_not_modify_order_status(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
        ]);
        $this->createPayment($order, ['status' => Payment::STATUS_PENDING]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(200);

        $order->refresh();
        $this->assertEquals(Order::STATUS_PENDING, $order->order_status);
    }

    public function test_confirm_rejects_cancelled_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_CANCELLED,
        ]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(409)
            ->assertJson(['message' => 'Cannot confirm payment for a cancelled order.']);
    }

    public function test_confirm_rejects_already_paid_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PAID,
        ]);
        $this->createPayment($order, [
            'status' => Payment::STATUS_PAID,
            'paid_at' => now(),
        ]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(409);
    }

    public function test_initialize_is_idempotent_for_pending_payment(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table);
        $existingPayment = $this->createPayment($order, ['status' => Payment::STATUS_PENDING]);

        $response = $this->postJson($this->paymentUrl($restaurant, $order));

        $response->assertStatus(201);

        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseHas('payments', [
            'id' => $existingPayment->id,
            'status' => Payment::STATUS_PENDING,
        ]);
    }

    public function test_confirm_is_idempotent_for_paid_payment(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PAID,
        ]);
        $paidPayment = $this->createPayment($order, [
            'status' => Payment::STATUS_PAID,
            'paid_at' => now(),
        ]);

        $response = $this->postJson($this->confirmUrl($restaurant, $order));

        $response->assertStatus(409);

        $paidPayment->refresh();
        $this->assertEquals(Payment::STATUS_PAID, $paidPayment->status);
    }

    public function test_already_paid_order_remains_consistent(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_CONFIRMED,
        ]);
        $this->createPayment($order, [
            'status' => Payment::STATUS_PAID,
            'paid_at' => now(),
        ]);

        $initResponse = $this->postJson($this->paymentUrl($restaurant, $order));
        $initResponse->assertStatus(409);

        $confirmResponse = $this->postJson($this->confirmUrl($restaurant, $order));
        $confirmResponse->assertStatus(409);

        $order->refresh();
        $this->assertEquals(Order::PAYMENT_STATUS_PAID, $order->payment_status);
        $this->assertEquals(Order::STATUS_CONFIRMED, $order->order_status);
    }

    public function test_initialize_rejects_wrong_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $table = $this->createDiningTable($restaurantA);
        $order = $this->createOrder($restaurantA, $table);

        $response = $this->postJson($this->paymentUrl($restaurantB, $order));

        $response->assertStatus(404);
    }

    public function test_confirm_rejects_wrong_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $table = $this->createDiningTable($restaurantA);
        $order = $this->createOrder($restaurantA, $table);
        $this->createPayment($order);

        $response = $this->postJson($this->confirmUrl($restaurantB, $order));

        $response->assertStatus(404);
    }
}
