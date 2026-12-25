<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class RestaurantTakeawaySettingsTest extends TestCase
{
    use CreatesTestData;

    public function test_enable_takeaway_defaults_to_false(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/settings");

        $response->assertStatus(200)
            ->assertJsonPath('data.enable_takeaway', false);
    }

    public function test_owner_can_enable_takeaway(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/settings", [
            'enable_takeaway' => true,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.enable_takeaway', true);

        $this->assertDatabaseHas('restaurant_settings', [
            'restaurant_id' => $restaurant->id,
            'enable_takeaway' => 1,
        ]);
    }

    public function test_owner_can_disable_takeaway(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $restaurant->settings()->update(['enable_takeaway' => true]);

        $this->actingAs($owner, 'web');

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/settings", [
            'enable_takeaway' => false,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.enable_takeaway', false);
    }

    public function test_delivery_settings_defaults(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $this->getJson("/api/v1/restaurants/{$restaurant->slug}/settings")
            ->assertStatus(200)
            ->assertJsonPath('data.enable_delivery', false)
            ->assertJsonPath('data.minimum_delivery_order', 0)
            ->assertJsonPath('data.estimated_delivery_time', null)
            ->assertJsonPath('data.delivery_notes_enabled', true)
            ->assertJsonPath('data.delivery_payment_cash_enabled', true)
            ->assertJsonPath('data.delivery_payment_online_enabled', true);
    }

    public function test_owner_can_update_delivery_settings(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/settings", [
            'enable_delivery' => true,
            'minimum_delivery_order' => '15.00',
            'estimated_delivery_time' => 40,
            'delivery_notes_enabled' => false,
            'delivery_payment_cash_enabled' => true,
            'delivery_payment_online_enabled' => false,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.enable_delivery', true)
            ->assertJsonPath('data.estimated_delivery_time', 40)
            ->assertJsonPath('data.delivery_notes_enabled', false)
            ->assertJsonPath('data.delivery_payment_cash_enabled', true)
            ->assertJsonPath('data.delivery_payment_online_enabled', false);

        $this->assertEquals(15.0, $response->json('data.minimum_delivery_order'));

        $this->assertDatabaseHas('restaurant_settings', [
            'restaurant_id' => $restaurant->id,
            'enable_delivery' => 1,
            'minimum_delivery_order' => '15.00',
            'estimated_delivery_time' => 40,
            'delivery_notes_enabled' => 0,
            'delivery_payment_cash_enabled' => 1,
            'delivery_payment_online_enabled' => 0,
        ]);
    }

    public function test_owner_can_persist_surprise_me_and_public_menu_exposes_it(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->actingAs($owner, 'web');

        $this->putJson("/api/v1/restaurants/{$restaurant->slug}/settings", [
            'enable_surprise_me' => true,
        ])->assertOk()->assertJsonPath('data.enable_surprise_me', true);

        $this->assertDatabaseHas('restaurant_settings', [
            'restaurant_id' => $restaurant->id,
            'enable_surprise_me' => 1,
        ]);

        $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/menu")
            ->assertOk()
            ->assertJsonPath('data.restaurant.settings.enable_surprise_me', true);
    }
}
