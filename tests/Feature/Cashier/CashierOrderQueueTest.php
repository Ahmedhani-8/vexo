<?php

declare(strict_types=1);

namespace Tests\Feature\Cashier;

use App\Models\Order;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class CashierOrderQueueTest extends TestCase
{
    use CreatesTestData;

    private function as($user): void
    {
        $this->actingAs($user, 'web');
    }

    public function test_cashier_queue_filters_by_order_type_takeaway(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_DINE_IN,
            'source' => 'qr',
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $takeaway = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'source' => 'takeaway',
            'table_id' => null,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders?order_type=takeaway");

        $response->assertStatus(200);

        $orderNumbers = collect($response->json('data'))->pluck('order_number')->all();
        $this->assertSame([$takeaway->order_number], $orderNumbers);
        $this->assertSame(Order::TYPE_TAKEAWAY, $response->json('data.0.order_type'));
    }

    public function test_cashier_queue_filters_by_order_type_dine_in(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $dineIn = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_DINE_IN,
            'source' => 'qr',
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'source' => 'takeaway',
            'table_id' => null,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders?order_type=dine_in");

        $response->assertStatus(200);

        $orderNumbers = collect($response->json('data'))->pluck('order_number')->all();
        $this->assertSame([$dineIn->order_number], $orderNumbers);
        $this->assertSame(Order::TYPE_DINE_IN, $response->json('data.0.order_type'));
    }

    public function test_cashier_queue_returns_all_types_without_filter(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $dineIn = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_DINE_IN,
            'source' => 'qr',
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $takeaway = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'source' => 'takeaway',
            'table_id' => null,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders");

        $response->assertStatus(200);
        $this->assertCount(2, $response->json('data'));
    }

    public function test_cashier_queue_includes_new_orders_waiting_for_payment(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $order = $this->createOrder($restaurant, $table, [
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders");

        $response->assertStatus(200);
        $this->assertSame([$order->order_number], collect($response->json('data'))->pluck('order_number')->all());
    }
}
