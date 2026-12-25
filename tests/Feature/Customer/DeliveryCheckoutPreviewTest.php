<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\Order;
use App\Models\Restaurant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

final class DeliveryCheckoutPreviewTest extends TestCase
{
    use CreatesTestData;
    use RefreshDatabase;

    public function test_preview_includes_delivery_fee_and_estimated_minutes(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, [
            'fee' => '5.00',
            'estimated_minutes' => 30,
        ]);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.summary.subtotal', '10.00')
            ->assertJsonPath('data.summary.delivery_fee', '5.00')
            ->assertJsonPath('data.summary.estimated_delivery_minutes', 30)
            ->assertJsonPath('data.summary.total', '15.00');
    }

    public function test_preview_rejects_below_zone_minimum_order(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, ['minimum_order_amount' => '20.00']);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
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

    public function test_preview_enforces_restaurant_minimum_delivery_order(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $restaurant->settings()->update(['minimum_delivery_order' => '20.00']);
        $zone = $this->createDeliveryZone($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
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

    public function test_preview_falls_back_to_restaurant_estimated_delivery_time(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $restaurant->settings()->update(['estimated_delivery_time' => 45]);
        $zone = $this->createDeliveryZone($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
            'order_type' => Order::TYPE_DELIVERY,
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '10 Main Street',
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.summary.estimated_delivery_minutes', 45)
            ->assertJsonPath('data.summary.delivery_fee', '5.00')
            ->assertJsonPath('data.summary.total', '25.00');
    }

    public function test_preview_rejects_inactive_zone(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, ['is_active' => false]);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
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

    public function test_preview_rejects_zone_from_other_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $this->enableChannel($restaurantA, 'enable_delivery');
        $zoneB = $this->createDeliveryZone($restaurantB);
        $product = $this->createProduct($restaurantA, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantA->slug}/checkout/preview", [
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

    public function test_preview_rejects_delivery_when_disabled(): void
    {
        $restaurant = $this->createRestaurant();
        $zone = $this->createDeliveryZone($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/checkout/preview", [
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

    public function test_create_rejects_below_zone_minimum_order(): void
    {
        $restaurant = $this->createRestaurant();
        $this->enableChannel($restaurant, 'enable_delivery');
        $zone = $this->createDeliveryZone($restaurant, ['minimum_order_amount' => '20.00']);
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

        $this->assertDatabaseCount('orders', 0);
    }

    private function enableChannel(Restaurant $restaurant, string $column): void
    {
        $restaurant->settings()->update([$column => true]);
        $restaurant->load('settings');
    }
}
