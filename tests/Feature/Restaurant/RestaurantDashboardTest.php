<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use App\Models\Order;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class RestaurantDashboardTest extends TestCase
{
    use CreatesTestData;

    public function test_dashboard_returns_zero_with_no_orders(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $this->createProduct($restaurant, $category);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $stats = $response->json('data.stats');
        $this->assertEquals(0, $stats['total_orders']);
        $this->assertEquals(0, $stats['revenue']);
        $this->assertEquals(1, $stats['products_count']);
        $this->assertEquals(1, $stats['tables_count']);
        $this->assertEquals(1, $stats['categories_count']);
    }

    public function test_dashboard_shows_order_stats_after_creation(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);
        $table = $this->createDiningTable($restaurant);

        $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
            'total' => '28.58',
        ]);

        $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_CONFIRMED,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
            'total' => '15.00',
        ]);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $stats = $response->json('data.stats');
        $this->assertEquals(2, $stats['total_orders']);
        $this->assertEquals(1, $stats['pending_orders']);
        $this->assertEquals(1, $stats['confirmed_orders']);
        $this->assertEquals(0, $stats['revenue']);
    }

    public function test_dashboard_shows_revenue_after_paid_order(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);
        $table = $this->createDiningTable($restaurant);

        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_COMPLETED,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'total' => '50.00',
        ]);

        $this->createOrderItem($restaurant, $order, $product, [
            'quantity' => 3,
            'line_total' => '38.97',
        ]);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $stats = $response->json('data.stats');
        $this->assertEquals(1, $stats['total_orders']);
        $this->assertEquals(1, $stats['completed_orders']);
        $this->assertEquals(50.0, $stats['revenue']);

        $popularProducts = $response->json('data.popular_products');
        $this->assertCount(1, $popularProducts);
        $this->assertEquals('Burger', $popularProducts[0]['name']);
        $this->assertEquals(3, $popularProducts[0]['quantity_sold']);
    }

    public function test_daily_rollover_returns_a_valid_pdf(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->createOrder($restaurant, null, [
            'customer_name' => 'Test Customer',
            'customer_phone' => '0590000000',
            'placed_at' => now(),
            'total' => '25.00',
        ]);

        $this->loginAs($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/daily-rollover", [
            'format' => 'pdf',
        ]);

        $response->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_dashboard_recent_orders_reflect_actual_orders(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $this->createOrder($restaurant, $table, [
            'customer_name' => 'Alice',
            'order_status' => Order::STATUS_PENDING,
        ]);

        $this->createOrder($restaurant, $table, [
            'customer_name' => 'Bob',
            'order_status' => Order::STATUS_COMPLETED,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
        ]);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $recentOrders = $response->json('data.recent_orders');
        $this->assertCount(2, $recentOrders);
        $this->assertEquals('Bob', $recentOrders[0]['customer_name']);
        $this->assertEquals('Alice', $recentOrders[1]['customer_name']);
    }

    public function test_dashboard_charts_have_correct_structure(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $revenueByDay = $response->json('data.revenue_by_day');
        $this->assertIsArray($revenueByDay);
        $this->assertCount(30, $revenueByDay);
        $this->assertArrayHasKey('date', $revenueByDay[0]);
        $this->assertArrayHasKey('revenue', $revenueByDay[0]);

        $ordersByDay = $response->json('data.orders_by_day');
        $this->assertIsArray($ordersByDay);
        $this->assertCount(30, $ordersByDay);
        $this->assertArrayHasKey('date', $ordersByDay[0]);
        $this->assertArrayHasKey('count', $ordersByDay[0]);

        $ordersByStatus = $response->json('data.orders_by_status');
        $this->assertArrayHasKey('pending', $ordersByStatus);
        $this->assertArrayHasKey('confirmed', $ordersByStatus);
        $this->assertArrayHasKey('preparing', $ordersByStatus);
        $this->assertArrayHasKey('ready', $ordersByStatus);
        $this->assertArrayHasKey('completed', $ordersByStatus);
        $this->assertArrayHasKey('cancelled', $ordersByStatus);
    }

    public function test_dashboard_includes_online_ordering_stats(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, ['price' => '12.50']);
        $table = $this->createDiningTable($restaurant);
        $zone = $this->createDeliveryZone($restaurant, ['fee' => '5.00']);

        $pickupOrder = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'source' => 'web',
            'table_id' => null,
            'pickup_at' => now()->addHour(),
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'total' => '12.50',
        ]);
        $this->createOrderItem($restaurant, $pickupOrder, $product, [
            'quantity' => 1,
            'line_total' => '12.50',
        ]);

        $deliveryOrder = $this->createOrder($restaurant, $table, [
            'order_type' => Order::TYPE_DELIVERY,
            'source' => 'web',
            'table_id' => null,
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '12 Main Street',
            'delivery_fee' => '5.00',
            'order_status' => Order::STATUS_COMPLETED,
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'total' => '17.50',
        ]);
        $this->createOrderItem($restaurant, $deliveryOrder, $product, [
            'quantity' => 1,
            'line_total' => '12.50',
        ]);

        $this->loginAs($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/dashboard");

        $response->assertStatus(200);

        $onlineOrdering = $response->json('data.online_ordering');
        $this->assertEquals(2, $onlineOrdering['today_orders']);
        $this->assertEquals(30.0, $onlineOrdering['today_revenue']);
        $this->assertEquals(15.0, $onlineOrdering['average_order_value']);
        $this->assertEquals(1, $onlineOrdering['pickup_orders']);
        $this->assertEquals(1, $onlineOrdering['delivery_orders']);
        $this->assertEquals(1, $onlineOrdering['pending_orders']);
        $this->assertEquals(1, $onlineOrdering['completed_orders']);
        $this->assertEquals(0, $onlineOrdering['cancelled_orders']);
    }
}
