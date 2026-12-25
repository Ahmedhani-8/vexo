<?php

declare(strict_types=1);

namespace Tests\Feature\Tenancy;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class TenantIsolationTest extends TestCase
{
    use CreatesTestData;

    private function as($user): void
    {
        $this->actingAs($user, 'web');
    }

    public function test_owner_cannot_view_other_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}");
        $response->assertStatus(403);
    }

    public function test_owner_cannot_update_other_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->putJson("/api/v1/restaurants/{$restaurantB->slug}", [
            'name' => 'Hacked Restaurant',
        ]);
        $response->assertStatus(403);
    }

    public function test_owner_cannot_delete_other_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->deleteJson("/api/v1/restaurants/{$restaurantB->slug}");
        $response->assertStatus(403);
    }

    public function test_owner_cannot_read_other_restaurant_products(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/products");
        $response->assertStatus(403);
    }

    public function test_owner_cannot_update_other_restaurant_products(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $productB = $this->createProduct($restaurantB, null, ['slug' => 'update-cross']);

        $this->as($ownerA);

        $response = $this->putJson("/api/v1/restaurants/{$restaurantB->slug}/products/{$productB->slug}", [
            'name' => 'Hacked Product',
        ]);
        $response->assertStatus(403);
    }

    public function test_owner_cannot_delete_other_restaurant_products(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $productB = $this->createProduct($restaurantB, null, ['slug' => 'delete-cross']);

        $this->as($ownerA);

        $response = $this->deleteJson("/api/v1/restaurants/{$restaurantB->slug}/products/{$productB->slug}");
        $response->assertStatus(403);
    }

    public function test_owner_cannot_create_product_in_other_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->postJson("/api/v1/restaurants/{$restaurantB->slug}/products", [
            'name' => 'Hacked Product',
            'slug' => 'hacked-product',
            'price' => '9.99',
            'category_id' => 1,
        ]);
        $response->assertStatus(403);
    }

    public function test_owner_cannot_regenerate_other_restaurant_qr(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $tableB = $this->createDiningTable($restaurantB);

        $this->as($ownerA);

        $response = $this->postJson("/api/v1/restaurants/{$restaurantB->slug}/tables/{$tableB->id}/qr-code");
        $response->assertStatus(403);
    }

    public function test_owner_cannot_access_other_restaurant_orders(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->as($ownerA);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/cashier/orders");
        $response->assertStatus(403);
    }

    public function test_owner_can_view_own_restaurant(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}");
        $response->assertStatus(200)
            ->assertJson(['message' => 'Restaurant retrieved.']);
    }

    public function test_owner_can_update_own_restaurant(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->as($owner);

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}", [
            'name' => 'Updated Restaurant',
        ]);
        $response->assertStatus(200);
    }

    public function test_owner_can_manage_own_products(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $this->as($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/products");
        $response->assertStatus(200);
    }

    public function test_owner_can_regenerate_own_qr(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant);

        $this->as($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/tables/{$table->id}/qr-code");
        $response->assertStatus(200);
    }

    public function test_super_admin_can_view_any_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->as($superAdmin);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}");
        $response->assertStatus(200);
    }

    public function test_super_admin_can_manage_any_restaurant_products(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->as($superAdmin);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/products");
        $response->assertStatus(200);
    }

    public function test_cashier_cannot_access_other_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);
        $cashier = $this->createCashier(null, $restaurantA);

        $this->as($cashier);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/cashier/orders");
        $response->assertStatus(403);
    }

    public function test_unauthenticated_cannot_access_restaurant_owner_routes(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}");
        $response->assertStatus(401);
    }
}
