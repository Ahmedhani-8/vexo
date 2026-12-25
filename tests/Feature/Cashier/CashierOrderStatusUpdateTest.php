<?php

declare(strict_types=1);

namespace Tests\Feature\Cashier;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class CashierOrderStatusUpdateTest extends TestCase
{
    use CreatesTestData;

    private function as($user): void
    {
        $this->actingAs($user, 'web');
    }

    private function createPaidOrder(Restaurant $restaurant, ?\App\Models\DiningTable $table = null, array $overrides = []): Order
    {
        return $this->createOrder($restaurant, $table, array_merge([
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
            'source' => 'qr',
        ], $overrides));
    }

    private function createPaidOrders(Restaurant $restaurant): array
    {
        $table = $this->createDiningTable($restaurant);

        return [
            $this->createPaidOrder($restaurant, $table),
            $this->createPaidOrder($restaurant, $table),
            $this->createPaidOrder($restaurant, $table, ['order_status' => Order::STATUS_COMPLETED]),
        ];
    }

    private function updateStatus(Restaurant $restaurant, Order $order, string $status): \Illuminate\Testing\TestResponse
    {
        return $this->patchJson(
            "/api/v1/restaurants/{$restaurant->slug}/cashier/orders/{$order->order_number}/status",
            ['status' => $status],
        );
    }

    public function test_updating_order_a_changes_only_order_a(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        [$orderA, $orderB, $orderC] = $this->createPaidOrders($restaurant);

        $this->as($owner);

        $response = $this->updateStatus($restaurant, $orderA, Order::STATUS_CONFIRMED);

        $response->assertStatus(200);
        $response->assertJsonPath('data.order_number', $orderA->order_number);
        $response->assertJsonPath('data.order_status', Order::STATUS_CONFIRMED);

        $this->assertSame(Order::STATUS_CONFIRMED, $orderA->fresh()->order_status);
        $this->assertSame(Order::STATUS_PENDING, $orderB->fresh()->order_status);
        $this->assertSame(Order::STATUS_COMPLETED, $orderC->fresh()->order_status);
    }

    public function test_confirming_order_with_manual_transfer_marks_payment_as_paid(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $order = $this->createOrder($restaurant, null, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'source' => 'web',
            'table_id' => null,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
            'order_status' => Order::STATUS_PENDING,
        ]);
        $payment = $this->createPayment($order, [
            'provider' => 'manual_transfer',
            'raw_response_json' => [
                'payment_method' => 'transfer',
                'receipt_path' => 'payment-receipts/receipt.jpg',
            ],
        ]);

        $this->as($owner);

        $response = $this->updateStatus($restaurant, $order, Order::STATUS_CONFIRMED);

        $response->assertStatus(200);
        $this->assertSame(Order::PAYMENT_STATUS_PAID, $order->fresh()->payment_status);
        $this->assertSame(Payment::STATUS_PAID, $payment->fresh()->status);
        $this->assertNotNull($payment->fresh()->paid_at);
    }

    public function test_unrelated_orders_stay_unchanged_through_full_workflow(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        [$orderA, $orderB, $orderC] = $this->createPaidOrders($restaurant);

        $this->as($owner);

        foreach ([
            Order::STATUS_CONFIRMED,
            Order::STATUS_PREPARING,
            Order::STATUS_READY,
            Order::STATUS_COMPLETED,
        ] as $status) {
            $response = $this->updateStatus($restaurant, $orderA, $status);
            $response->assertStatus(200);
            $response->assertJsonPath('data.order_status', $status);

            $this->assertSame($status, $orderA->fresh()->order_status);
            $this->assertSame(Order::STATUS_PENDING, $orderB->fresh()->order_status);
            $this->assertSame(Order::STATUS_COMPLETED, $orderC->fresh()->order_status);
        }
    }

    public function test_owner_cannot_update_another_restaurants_order(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $tableA = $this->createDiningTable($restaurantA);
        $orderA = $this->createPaidOrder($restaurantA, $tableA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerB);

        $response = $this->updateStatus($restaurantB, $orderA, Order::STATUS_CONFIRMED);

        $response->assertStatus(404);
        $this->assertSame(Order::STATUS_PENDING, $orderA->fresh()->order_status);
    }

    public function test_invalid_status_transition_is_rejected_and_order_unchanged(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $orderA = $this->createPaidOrder($restaurant);

        $this->as($owner);

        $response = $this->updateStatus($restaurant, $orderA, Order::STATUS_READY);

        $response->assertStatus(422);
        $this->assertSame(Order::STATUS_PENDING, $orderA->fresh()->order_status);
    }

    public function test_status_counts_reflect_exactly_one_changed_order(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        [$orderA, , ] = $this->createPaidOrders($restaurant);

        $this->as($owner);

        $url = "/api/v1/restaurants/{$restaurant->slug}/cashier/orders/status-counts";

        $before = $this->getJson($url)->assertStatus(200)->json('data');
        $this->assertSame(3, $before['total']);
        $this->assertSame(2, $before['pending']);
        $this->assertSame(0, $before['confirmed']);
        $this->assertSame(1, $before['completed']);

        $this->updateStatus($restaurant, $orderA, Order::STATUS_CONFIRMED)->assertStatus(200);

        $after = $this->getJson($url)->assertStatus(200)->json('data');
        $this->assertSame(3, $after['total']);
        $this->assertSame(1, $after['pending']);
        $this->assertSame(1, $after['confirmed']);
        $this->assertSame(1, $after['completed']);
    }
}
