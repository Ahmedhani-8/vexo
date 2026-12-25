<?php

declare(strict_types=1);

namespace Tests\Feature\Orders;

use App\Models\Order;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class OrderChannelMigrationTest extends TestCase
{
    use CreatesTestData;

    public function test_fresh_migration_creates_delivery_zones_table(): void
    {
        $this->assertTrue(Schema::hasTable('delivery_zones'));

        foreach (['id', 'restaurant_id', 'name', 'fee', 'is_active', 'created_at', 'updated_at'] as $column) {
            $this->assertTrue(Schema::hasColumn('delivery_zones', $column), "Missing column {$column} on delivery_zones.");
        }
    }

    public function test_fresh_migration_adds_order_channel_columns(): void
    {
        foreach ([
            'order_type',
            'pickup_at',
            'delivery_zone_id',
            'delivery_address',
            'delivery_landmark',
            'delivery_notes',
            'delivery_fee',
            'driver_id',
            'delivery_status',
            'payment_method',
        ] as $column) {
            $this->assertTrue(Schema::hasColumn('orders', $column), "Missing column {$column} on orders.");
        }
    }

    public function test_fresh_migration_adds_feature_flags_to_restaurant_settings(): void
    {
        foreach ([
            'enable_waiter_call',
            'enable_bill_request',
            'enable_takeaway',
            'enable_delivery',
            'enable_surprise_me',
            'enable_vexo_buddy',
            'driver_assignment_mode',
        ] as $column) {
            $this->assertTrue(Schema::hasColumn('restaurant_settings', $column), "Missing column {$column} on restaurant_settings.");
        }
    }

    public function test_fresh_migration_adds_order_indexes(): void
    {
        $indexes = collect(Schema::getIndexes('orders'))->pluck('name')->all();

        $this->assertContains('orders_restaurant_created_at_index', $indexes);
        $this->assertContains('orders_restaurant_type_status_index', $indexes);
        $this->assertContains('orders_driver_id_index', $indexes);
        $this->assertContains('orders_delivery_zone_id_index', $indexes);
    }

    public function test_existing_orders_default_to_dine_in(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $this->createOrder($restaurant, $table);

        $order = Order::query()->latest('id')->first();
        $this->assertSame(Order::TYPE_DINE_IN, $order->order_type);
        $this->assertNull($order->delivery_zone_id);
        $this->assertNull($order->driver_id);
        $this->assertNull($order->delivery_status);
        $this->assertNull($order->pickup_at);
        $this->assertSame('0.00', $order->delivery_fee);
    }

    public function test_existing_dine_in_qr_flow_remains_unchanged(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('orders', [
            'order_number' => $response->json('data.order_number'),
            'order_type' => Order::TYPE_DINE_IN,
            'table_id' => $table->id,
            'delivery_status' => null,
        ]);
    }

    public function test_delivery_zone_belongs_to_restaurant(): void
    {
        $restaurant = $this->createRestaurant();
        $zone = $this->createDeliveryZone($restaurant, ['name' => 'North District', 'fee' => '3.50']);

        $this->assertSame($restaurant->id, $zone->restaurant->id);
        $this->assertTrue($zone->is_active);
        $this->assertSame('3.50', $zone->fee);
        $this->assertSame(1, $restaurant->deliveryZones()->count());
    }

    public function test_delivery_zone_defaults_to_active_with_zero_fee(): void
    {
        $restaurant = $this->createRestaurant();
        $zone = $this->createDeliveryZone($restaurant, ['fee' => '0.00']);

        $this->assertTrue($zone->is_active);
        $this->assertSame('0.00', $zone->fee);
    }

    public function test_restaurant_settings_feature_flags_default_to_disabled(): void
    {
        $restaurant = $this->createRestaurant();
        $settings = $restaurant->settings;

        $this->assertFalse((bool) $settings->enable_waiter_call);
        $this->assertFalse((bool) $settings->enable_bill_request);
        $this->assertFalse((bool) $settings->enable_takeaway);
        $this->assertFalse((bool) $settings->enable_delivery);
        $this->assertFalse((bool) $settings->enable_surprise_me);
        $this->assertFalse((bool) $settings->enable_vexo_buddy);
        $this->assertSame('approval', $settings->driver_assignment_mode);
    }

    public function test_database_seeder_runs_against_fresh_migration(): void
    {
        $this->seed();

        $this->assertDatabaseHas('users', ['email' => 'admin@tablio.test']);
        $this->assertDatabaseHas('restaurants', ['slug' => 'test-restaurant']);
        $this->assertTrue(Schema::hasTable('delivery_zones'));
    }
}
