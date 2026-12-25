<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class SuperAdminRestaurantDeletionTest extends TestCase
{
    use CreatesTestData;

    public function test_deleting_restaurant_soft_deletes_owner_when_no_other_restaurants(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertOk();

        $this->assertSoftDeleted('restaurants', ['id' => $restaurant->id]);
        $this->assertSoftDeleted('users', ['id' => $owner->id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'status' => 'deleted']);
    }

    public function test_deleting_restaurant_preserves_owner_when_they_own_another(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $owner = $this->createRestaurantOwner();
        $restaurant1 = $this->createRestaurant($owner);
        $restaurant2 = $this->createRestaurant($owner, ['name' => 'Second Restaurant']);

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant1->id}");

        $response->assertOk();

        $this->assertSoftDeleted('restaurants', ['id' => $restaurant1->id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'deleted_at' => null]);
    }

    public function test_deleting_restaurant_revokes_owner_tokens(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $owner->createToken('test-token');

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertOk();
        $this->assertCount(0, $owner->fresh()->tokens);
    }

    public function test_deleting_restaurant_preserves_orders_and_records(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $order = $this->createOrder($restaurant);

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertOk();
        $this->assertSoftDeleted('restaurants', ['id' => $restaurant->id]);
        $this->assertDatabaseHas('orders', ['id' => $order->id]);
    }

    public function test_super_admin_account_is_protected_from_deletion(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant($superAdmin);

        $response = $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response->assertOk();
        $this->assertDatabaseHas('users', ['id' => $superAdmin->id, 'deleted_at' => null]);
    }

    public function test_deleted_owner_cannot_login(): void
    {
        $owner = $this->createRestaurantOwner();
        $owner->update(['status' => 'deleted']);
        $owner->delete();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $owner->email,
            'password' => 'password',
        ]);

        $response->assertStatus(422);
    }

    public function test_users_list_excludes_soft_deleted_users(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $this->deleteJson("/api/v1/admin/super-admin/restaurants/{$restaurant->id}");

        $response = $this->getJson('/api/v1/admin/super-admin/users');

        $response->assertOk();
        $data = $response->json('data');
        $userIds = array_column($data, 'id');
        $this->assertNotContains($owner->id, $userIds);
    }
}
