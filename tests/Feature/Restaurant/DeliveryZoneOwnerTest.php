<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use App\Models\DeliveryZone;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class DeliveryZoneOwnerTest extends TestCase
{
    use CreatesTestData;

    public function test_owner_can_create_a_zone(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones", [
            'name' => 'North District',
            'fee' => '4.50',
            'minimum_order_amount' => '20.00',
            'estimated_minutes' => 35,
            'is_active' => true,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'North District')
            ->assertJsonPath('data.fee', 4.5)
            ->assertJsonPath('data.estimated_minutes', 35)
            ->assertJsonPath('data.is_active', true);

        $this->assertEquals(20.0, $response->json('data.minimum_order_amount'));

        $this->assertDatabaseHas('delivery_zones', [
            'restaurant_id' => $restaurant->id,
            'name' => 'North District',
            'fee' => '4.50',
            'minimum_order_amount' => '20.00',
            'estimated_minutes' => 35,
            'is_active' => 1,
        ]);
    }

    public function test_owner_can_update_a_zone(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $zone = $this->createDeliveryZone($restaurant, ['name' => 'Old Name', 'fee' => '1.00']);

        $this->actingAs($owner, 'web');

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones/{$zone->id}", [
            'name' => 'New Name',
            'fee' => '6.75',
            'estimated_minutes' => 45,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.fee', 6.75)
            ->assertJsonPath('data.estimated_minutes', 45);

        $this->assertDatabaseHas('delivery_zones', [
            'id' => $zone->id,
            'name' => 'New Name',
            'fee' => '6.75',
        ]);
    }

    public function test_owner_can_disable_a_zone(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $zone = $this->createDeliveryZone($restaurant);

        $this->actingAs($owner, 'web');

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones/{$zone->id}", [
            'is_active' => false,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.is_active', false);

        $this->assertFalse((bool) $zone->refresh()->is_active);
    }

    public function test_owner_can_delete_a_zone(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $zone = $this->createDeliveryZone($restaurant);

        $this->actingAs($owner, 'web');

        $response = $this->deleteJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones/{$zone->id}");

        $response->assertStatus(200);

        $this->assertNull(DeliveryZone::find($zone->id));
    }

    public function test_owner_can_list_zones(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->createDeliveryZone($restaurant, ['name' => 'Alpha']);
        $this->createDeliveryZone($restaurant, ['name' => 'Beta']);

        $this->actingAs($owner, 'web');

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones");

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data');
    }

    public function test_zone_validation_rules(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones", [
            'name' => '',
            'fee' => -1,
            'minimum_order_amount' => -5,
            'estimated_minutes' => -10,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'fee', 'minimum_order_amount', 'estimated_minutes']);
    }

    public function test_owner_cannot_manage_another_restaurants_zones(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $zoneB = $this->createDeliveryZone($restaurantB);

        $this->actingAs($ownerA, 'web');

        $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/delivery-zones")
            ->assertStatus(403);

        $this->postJson("/api/v1/restaurants/{$restaurantB->slug}/delivery-zones", [
            'name' => 'Hacked',
            'fee' => '1.00',
        ])->assertStatus(403);

        $this->putJson("/api/v1/restaurants/{$restaurantA->slug}/delivery-zones/{$zoneB->id}", [
            'name' => 'Hacked',
        ])->assertStatus(404);

        $this->deleteJson("/api/v1/restaurants/{$restaurantA->slug}/delivery-zones/{$zoneB->id}")
            ->assertStatus(404);
    }

    public function test_unauthenticated_cannot_manage_zones(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->getJson("/api/v1/restaurants/{$restaurant->slug}/delivery-zones")
            ->assertStatus(401);
    }
}
