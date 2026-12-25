<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class PublicDeliveryZoneTest extends TestCase
{
    use CreatesTestData;

    public function test_public_endpoint_returns_active_zones_only(): void
    {
        $restaurant = $this->createRestaurant();
        $restaurant->settings()->update(['enable_delivery' => true]);
        $this->createDeliveryZone($restaurant, ['name' => 'Active One', 'fee' => '2.00', 'minimum_order_amount' => '15.00', 'estimated_minutes' => 25]);
        $this->createDeliveryZone($restaurant, ['name' => 'Active Two', 'fee' => '5.00']);
        $this->createDeliveryZone($restaurant, ['name' => 'Inactive', 'fee' => '9.00', 'is_active' => false]);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/delivery-zones");

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data');

        $names = collect($response->json('data'))->pluck('name')->all();
        $this->assertSame(['Active One', 'Active Two'], $names);

        $this->assertEquals(2.0, $response->json('data.0.fee'));
        $response->assertJsonPath('data.0.estimated_minutes', 25);
        $this->assertEquals(15.0, $response->json('data.0.minimum_order_amount'));
    }

    public function test_public_endpoint_does_not_leak_owner_fields(): void
    {
        $restaurant = $this->createRestaurant();
        $restaurant->settings()->update(['enable_delivery' => true]);
        $this->createDeliveryZone($restaurant);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/delivery-zones");

        $response->assertJsonMissing(['data.0.restaurant_id'])
            ->assertJsonMissing(['data.0.is_active'])
            ->assertJsonMissing(['data.0.created_at']);
    }

    public function test_disabled_delivery_returns_no_selectable_delivery_flow(): void
    {
        $restaurant = $this->createRestaurant();
        $this->createDeliveryZone($restaurant);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/delivery-zones");

        $response->assertStatus(200)
            ->assertJsonCount(0, 'data');
    }

    public function test_public_endpoint_requires_valid_restaurant(): void
    {
        $this->getJson('/api/v1/public/restaurants/nonexistent-restaurant/delivery-zones')
            ->assertStatus(404);
    }
}
