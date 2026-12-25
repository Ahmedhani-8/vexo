<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class SecurityTest extends TestCase
{
    use CreatesTestData;

    // ── Admin Dashboard ───────────────────────────────────────────

    public function test_anonymous_cannot_access_admin_dashboard(): void
    {
        $response = $this->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(401);
    }

    public function test_restaurant_owner_cannot_access_admin_dashboard(): void
    {
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);

        $response = $this->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(403);
    }

    public function test_cashier_cannot_access_admin_dashboard(): void
    {
        $restaurant = $this->createRestaurant();
        $cashier = $this->createCashier(null, $restaurant);
        $this->loginAs($cashier);

        $response = $this->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(403);
    }

    public function test_super_admin_can_access_admin_dashboard(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $response = $this->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Admin dashboard summary.',
            ]);
    }

    // ── Cross-Restaurant Order Isolation ──────────────────────────

    public function test_restaurant_a_cannot_access_restaurant_b_orders(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);

        $this->createOrder($restaurantB);

        $this->loginAs($ownerA);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/cashier/orders");

        $response->assertStatus(403);
    }

    public function test_cashier_of_restaurant_a_cannot_access_restaurant_b_orders(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);
        $cashier = $this->createCashier(null, $restaurantA);

        $this->createOrder($restaurantB);

        $this->loginAs($cashier);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantB->slug}/cashier/orders");

        $response->assertStatus(403);
    }

    // ── Cross-Restaurant Payment Isolation ────────────────────────

    public function test_restaurant_a_cannot_initialize_payment_for_restaurant_b_order(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);
        $tableB = $this->createDiningTable($restaurantB);
        $orderB = $this->createOrder($restaurantB, $tableB);

        $response = $this->postJson(
            "/api/v1/public/restaurants/{$restaurantA->slug}/orders/{$orderB->order_number}/payments/mock/initialize"
        );

        $response->assertStatus(404);
    }

    public function test_restaurant_a_cannot_confirm_payment_for_restaurant_b_order(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);
        $tableB = $this->createDiningTable($restaurantB);
        $orderB = $this->createOrder($restaurantB, $tableB);
        $this->createPayment($orderB);

        $response = $this->postJson(
            "/api/v1/public/restaurants/{$restaurantA->slug}/orders/{$orderB->order_number}/payments/mock/confirm"
        );

        $response->assertStatus(404);
    }

    public function test_order_number_alone_cannot_read_or_pay_for_an_order(): void
    {
        $restaurant = $this->createRestaurant();
        $order = $this->createOrder($restaurant);

        $showResponse = $this->getJson(
            "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}"
        );
        $paymentResponse = $this->postJson(
            "/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/payments/mock/initialize"
        );

        $showResponse->assertStatus(404);
        $paymentResponse->assertStatus(404);
    }

    public function test_order_access_token_allows_reading_the_matching_order(): void
    {
        $restaurant = $this->createRestaurant();
        $order = $this->createOrder($restaurant);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->getJson("/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}");

        $response->assertStatus(200);
    }
}
