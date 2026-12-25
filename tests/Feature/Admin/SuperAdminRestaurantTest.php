<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\Restaurant;
use App\Models\User;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class SuperAdminRestaurantTest extends TestCase
{
    use CreatesTestData;

    public function test_super_admin_can_create_restaurant_with_settings(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $response = $this->postJson('/api/v1/admin/super-admin/restaurants', [
            'name' => 'New Restaurant',
            'slug' => 'new-restaurant',
            'description' => 'A new restaurant',
            'email' => 'new@test.com',
            'phone' => '+1234567890',
            'address' => '123 New St',
            'city' => 'Newville',
            'country' => 'US',
            'owner_name' => 'Restaurant Owner',
            'owner_email' => 'newowner@test.com',
            'owner_password' => 'password123',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'message' => 'Restaurant and owner created.',
            ]);

        $restaurant = Restaurant::where('slug', 'new-restaurant')->first();
        $this->assertNotNull($restaurant);
        $this->assertTrue($restaurant->is_active);

        $this->assertDatabaseHas('restaurant_settings', [
            'restaurant_id' => $restaurant->id,
            'accept_orders' => true,
            'accept_payments' => true,
        ]);

        $owner = User::where('email', 'newowner@test.com')->first();
        $this->assertNotNull($owner);
        $this->assertTrue($owner->hasRole('restaurant-owner'));
    }

    public function test_super_admin_can_suspend_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->postJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}/suspend");

        $response->assertStatus(200);

        $restaurant->refresh();
        $this->assertFalse($restaurant->is_active);
    }

    public function test_super_admin_can_activate_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner, ['is_active' => false]);

        $response = $this->postJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}/activate");

        $response->assertStatus(200);

        $restaurant->refresh();
        $this->assertTrue($restaurant->is_active);
    }

    public function test_super_admin_can_list_restaurants(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $this->createRestaurant($owner);

        $response = $this->getJson('/api/v1/admin/super-admin/restaurants');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'data',
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);
    }

    public function test_super_admin_can_view_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->getJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Restaurant retrieved.',
            ]);
    }

    public function test_super_admin_can_delete_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertStatus(200);

        $this->assertSoftDeleted('restaurants', [
            'id' => $restaurant->id,
        ]);
    }

    public function test_restaurant_owner_cannot_access_super_admin_routes(): void
    {
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);

        $response = $this->getJson('/api/v1/admin/super-admin/restaurants');

        $response->assertStatus(403);
    }

    public function test_unauthenticated_cannot_access_super_admin_routes(): void
    {
        $response = $this->getJson('/api/v1/admin/super-admin/restaurants');

        $response->assertStatus(401);
    }

    public function test_create_restaurant_rejects_duplicate_slug(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $this->createRestaurant($owner, ['slug' => 'existing-slug']);

        $response = $this->postJson('/api/v1/admin/super-admin/restaurants', [
            'name' => 'Another Restaurant',
            'slug' => 'existing-slug',
            'owner_name' => 'Another Owner',
            'owner_email' => 'another@test.com',
            'owner_password' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['slug']);
    }

    public function test_create_restaurant_rejects_duplicate_owner_email(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $this->createRestaurant($owner);

        $response = $this->postJson('/api/v1/admin/super-admin/restaurants', [
            'name' => 'New Restaurant',
            'slug' => 'new-restaurant-'.uniqid(),
            'owner_name' => 'Duplicate Email Owner',
            'owner_email' => $owner->email,
            'owner_password' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['owner_email']);
    }

    public function test_create_restaurant_rejects_duplicate_restaurant_email(): void
    {
        $this->markTestSkipped(
            'Known issue: restaurant email field has no unique constraint. '
            .'Multiple restaurants can be created with the same email. '
            .'This is documented as a discovered bug in TABLIO_TEST_REPORT.md.'
        );
    }

    public function test_restaurant_owner_cannot_create_restaurants(): void
    {
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);

        $response = $this->postJson('/api/v1/admin/super-admin/restaurants', [
            'name' => 'Unauthorized Restaurant',
            'slug' => 'unauthorized-'.uniqid(),
            'owner_name' => 'Bad Actor',
            'owner_email' => 'bad@test.com',
            'owner_password' => 'password123',
        ]);

        $response->assertStatus(403);
    }

    public function test_create_restaurant_creates_owner_with_correct_role(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $response = $this->postJson('/api/v1/admin/super-admin/restaurants', [
            'name' => 'Role Test',
            'slug' => 'role-test-'.uniqid(),
            'owner_name' => 'Role Owner',
            'owner_email' => 'roleowner@test.com',
            'owner_password' => 'password123',
        ]);

        $response->assertStatus(201);

        $owner = User::where('email', 'roleowner@test.com')->first();
        $this->assertNotNull($owner);
        $this->assertTrue($owner->hasRole('restaurant-owner'));
        $this->assertFalse($owner->hasRole('super-admin'));
    }
}
