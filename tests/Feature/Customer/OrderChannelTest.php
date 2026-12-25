<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\Order;
use App\Models\Restaurant;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class OrderChannelTest extends TestCase
{
    use CreatesTestData;

    public function test_dine_in_order_without_order_type_defaults_to_dine_in(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(201)
            ->assertJson(['data' => ['order_type' => Order::TYPE_DINE_IN]]);

        $order = Order::find($response->json('data.id'));
        $this->assertNotNull($order);
        $this->assertSame(Order::TYPE_DINE_IN, $order->order_type);
        $this->assertSame($table->id, $order->table_id);
        $this->assertNull($order->pickup_at);
        $this->assertNull($order->delivery_status);
        $this->assertSame('0.00', $order->delivery_fee);
    }

    public function test_dine_in_order_rejects_delivery_fields(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DINE_IN,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['delivery_address']);
    }

    public function test_invalid_order_type_is_rejected(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => 'pickup',
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['order_type']);
    }

    public function test_restaurant_id_from_frontend_is_rejected(): void
    {
        $restaurant = $this->createRestaurant();
        $other = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'restaurant_id' => $other->id,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['restaurant_id']);
    }

    public function test_takeaway_order_requires_pickup_at(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['pickup_at']);
    }

    public function test_takeaway_order_rejects_table_token(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'pickup_at' => now()->addHour()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_takeaway_order_is_disabled_by_default(): void
    {
        $restaurant = $this->createRestaurant();
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => now()->addHour()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['order_type']);
    }

    public function test_takeaway_order_is_created_when_enabled(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $pickupAt = now()->addHour()->toDateTimeString();

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => $pickupAt,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(201);

        $order = Order::find($response->json('data.id'));
        $this->assertNotNull($order);
        $this->assertSame(Order::TYPE_TAKEAWAY, $order->order_type);
        $this->assertNull($order->table_id);
        $this->assertSame('web', $order->source);
        $this->assertTrue($order->pickup_at !== null && $order->pickup_at->isFuture());
        $this->assertSame('0.00', $order->delivery_fee);
        $this->assertSame('10.00', $order->total);
    }

    public function test_takeaway_order_accepts_pickup_at_in_the_past(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => now()->subMinute()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(201);
    }

    public function test_takeaway_order_created_via_dedicated_endpoint_without_order_type(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $pickupAt = now()->addHour()->toDateTimeString();

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/takeaway/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => $pickupAt,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(201)
            ->assertJson(['data' => ['order_type' => Order::TYPE_TAKEAWAY]]);

        $order = Order::find($response->json('data.id'));
        $this->assertNotNull($order);
        $this->assertSame(Order::TYPE_TAKEAWAY, $order->order_type);
        $this->assertSame('web', $order->source);
        $this->assertNull($order->table_id);
        $this->assertTrue($order->pickup_at !== null && $order->pickup_at->isFuture());
        $this->assertSame('10.00', $order->total);
    }

    public function test_takeaway_dedicated_endpoint_rejects_table_token(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/takeaway/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'pickup_at' => now()->addHour()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_takeaway_dedicated_endpoint_is_disabled_by_default(): void
    {
        $restaurant = $this->createRestaurant();
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/takeaway/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => now()->addHour()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['order_type']);
    }

    public function test_takeaway_checkout_preview_does_not_require_table_token(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_takeaway');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
            'order_type' => Order::TYPE_TAKEAWAY,
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'pickup_at' => now()->addHour()->toDateTimeString(),
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.table', null)
            ->assertJsonPath('data.table_token', null)
            ->assertJsonPath('data.summary.total', '10.00');
    }

    public function test_delivery_order_requires_delivery_fields(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['delivery_zone_id', 'delivery_address']);
    }

    public function test_delivery_order_rejects_table_token(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $table = $this->createDiningTable($restaurant);
        $zone = $this->createDeliveryZone($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'table_token' => $table->qr_token,
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_delivery_order_is_disabled_by_default(): void
    {
        $restaurant = $this->createRestaurant();
        $zone = $this->createDeliveryZone($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['order_type']);
    }

    public function test_delivery_order_is_created_with_zone_fee(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, ['fee' => '5.00']);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'delivery_landmark' => 'Near the park',
            'delivery_notes' => 'Ring the bell',
            'payment_method' => 'cod',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(201);

        $order = Order::find($response->json('data.id'));
        $this->assertNotNull($order);
        $this->assertSame(Order::TYPE_DELIVERY, $order->order_type);
        $this->assertNull($order->table_id);
        $this->assertSame('web', $order->source);
        $this->assertSame($zone->id, $order->delivery_zone_id);
        $this->assertSame('10 Main Street', $order->delivery_address);
        $this->assertSame('Near the park', $order->delivery_landmark);
        $this->assertSame('Ring the bell', $order->delivery_notes);
        $this->assertSame('5.00', $order->delivery_fee);
        $this->assertSame('15.00', $order->total);
        $this->assertSame(Order::DELIVERY_STATUS_PENDING, $order->delivery_status);
        $this->assertSame('cod', $order->payment_method);
        $this->assertSame('10 Main Street', $response->json('data.delivery_address'));
        $this->assertSame('delivery', $response->json('data.order_type'));
    }

    public function test_delivery_order_rejects_zone_from_other_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $this->enableChannel($restaurantA, 'enable_delivery');
        $zoneB = $this->createDeliveryZone($restaurantB);
        $product = $this->createProduct($restaurantA, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantA->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zoneB->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['delivery_zone_id']);
    }

    public function test_delivery_order_rejects_disabled_zone(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, ['is_active' => false]);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['delivery_zone_id']);
    }

    private function enableChannel(Restaurant $restaurant, string $column): void
    {
        $restaurant->settings()->update([$column => true]);
        $restaurant->load('settings');
    }
}
