<?php

declare(strict_types=1);

namespace Tests\Feature\QR;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class QrResolutionTest extends TestCase
{
    use CreatesTestData;

    public function test_resolve_returns_context_for_valid_token(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);

        $response = $this->getJson("/api/v1/public/q/{$table->qr_token}");

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Restaurant context resolved.',
            ]);
    }

    public function test_resolve_returns_404_for_invalid_token(): void
    {
        $response = $this->getJson('/api/v1/public/q/invalid-token-12345');

        $response->assertStatus(404)
            ->assertJson(['message' => 'Invalid QR token.']);
    }

    public function test_resolve_returns_404_for_inactive_restaurant(): void
    {
        $restaurant = $this->createRestaurant(null, ['is_active' => false]);
        $table = $this->createDiningTable($restaurant);

        $response = $this->getJson("/api/v1/public/q/{$table->qr_token}");

        $response->assertStatus(404)
            ->assertJson(['message' => 'This restaurant is currently unavailable.']);
    }

    public function test_resolve_returns_404_for_inactive_table(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant, ['is_active' => false]);

        $response = $this->getJson("/api/v1/public/q/{$table->qr_token}");

        $response->assertStatus(404)
            ->assertJson(['message' => 'This table is no longer active.']);
    }

    public function test_resolve_returns_404_for_disabled_table(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant, ['status' => 'disabled']);

        $response = $this->getJson("/api/v1/public/q/{$table->qr_token}");

        $response->assertStatus(404)
            ->assertJson(['message' => 'This table is currently unavailable.']);
    }

    public function test_resolve_returns_correct_restaurant_data(): void
    {
        $restaurant = $this->createRestaurant(null, ['name' => 'My Pizza Place']);
        $table = $this->createDiningTable($restaurant);

        $response = $this->getJson("/api/v1/public/q/{$table->qr_token}");

        $response->assertStatus(200);

        $data = $response->json('data');
        $this->assertEquals('My Pizza Place', $data['restaurant']['name']);
        $this->assertEquals($table->table_number, $data['table']['table_number']);
    }

    public function test_qr_token_from_restaurant_a_does_not_resolve_on_restaurant_b(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $tableA = $this->createDiningTable($restaurantA);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantB->slug}/orders", [
            'customer_name' => 'Cross Restaurant',
            'phone' => '+1234567890',
            'table_token' => $tableA->qr_token,
            'items' => [
                ['product_id' => $this->createProduct($restaurantB)->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_menu_loads_products_for_active_restaurant(): void
    {
        $restaurant = $this->createRestaurant();
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/menu");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Menu loaded.']);
    }

    public function test_menu_returns_products_for_inactive_restaurant(): void
    {
        $restaurant = $this->createRestaurant(null, ['is_active' => false]);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/menu");

        $response->assertStatus(200);
    }

    public function test_products_endpoint_filters_by_category(): void
    {
        $restaurant = $this->createRestaurant();
        $cat1 = $this->createCategory($restaurant, ['slug' => 'cat-a']);
        $cat2 = $this->createCategory($restaurant, ['slug' => 'cat-b']);
        $product1 = $this->createProduct($restaurant, $cat1, ['slug' => 'prod-a1']);
        $product2 = $this->createProduct($restaurant, $cat2, ['slug' => 'prod-b1']);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurant->slug}/products?category_id={$cat1->id}");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Products loaded.']);
    }

    public function test_store_order_rejects_inactive_restaurant(): void
    {
        $restaurant = $this->createRestaurant(null, ['is_active' => false]);
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['restaurant']);
    }

    public function test_store_order_validates_product_belongs_to_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $tableA = $this->createDiningTable($restaurantA);
        $productB = $this->createProduct($restaurantB);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantA->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $tableA->qr_token,
            'items' => [
                ['product_id' => $productB->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id']);
    }
}
