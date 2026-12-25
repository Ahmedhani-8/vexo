<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use App\Models\Product;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class ProductManagementTest extends TestCase
{
    use CreatesTestData;

    public function test_product_duplication_creates_copy(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, [
            'name' => 'Classic Burger',
            'slug' => 'classic-burger',
            'price' => '12.99',
            'is_available' => true,
            'is_featured' => true,
            'position' => 5,
        ]);

        $this->loginAs($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/products/{$product->slug}/duplicate");

        $response->assertStatus(201)
            ->assertJson([
                'message' => 'Product duplicated.',
            ]);

        $duplicated = Product::where('restaurant_id', $restaurant->id)
            ->where('id', '!=', $product->id)
            ->first();

        $this->assertNotNull($duplicated);
        $this->assertEquals('Classic Burger (Copy)', $duplicated->name);
        $this->assertEquals('12.99', $duplicated->price);
        $this->assertFalse($duplicated->is_available);
        $this->assertFalse($duplicated->is_featured);
        $this->assertEquals($category->id, $duplicated->category_id);
        $this->assertEquals($restaurant->id, $duplicated->restaurant_id);
    }

    public function test_product_duplication_preserves_images(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $product->images()->create([
            'restaurant_id' => $restaurant->id,
            'path' => 'products/test-image.jpg',
            'alt_text' => 'Test image',
            'sort_order' => 0,
            'is_primary' => true,
        ]);

        $this->loginAs($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/products/{$product->slug}/duplicate");

        $response->assertStatus(201);

        $duplicated = Product::where('restaurant_id', $restaurant->id)
            ->where('id', '!=', $product->id)
            ->first();

        $this->assertEquals(1, $duplicated->images()->count());
    }

    public function test_category_reorder_updates_positions(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $cat1 = $this->createCategory($restaurant, ['slug' => 'rc1', 'sort_order' => 0]);
        $cat2 = $this->createCategory($restaurant, ['slug' => 'rc2', 'sort_order' => 1]);
        $cat3 = $this->createCategory($restaurant, ['slug' => 'rc3', 'sort_order' => 2]);

        $this->loginAs($owner);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/categories/reorder", [
            'items' => [
                ['id' => $cat1->id, 'sort_order' => 2],
                ['id' => $cat2->id, 'sort_order' => 0],
                ['id' => $cat3->id, 'sort_order' => 1],
            ],
        ]);

        $response->assertStatus(200);

        $cat1->refresh();
        $cat2->refresh();
        $cat3->refresh();

        $this->assertEquals(2, $cat1->sort_order);
        $this->assertEquals(0, $cat2->sort_order);
        $this->assertEquals(1, $cat3->sort_order);
    }

    public function test_category_reorder_does_not_affect_products(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $cat1 = $this->createCategory($restaurant, ['slug' => 'nr1', 'sort_order' => 0]);
        $cat2 = $this->createCategory($restaurant, ['slug' => 'nr2', 'sort_order' => 1]);
        $product = $this->createProduct($restaurant, $cat1, ['position' => 5, 'slug' => 'nrprod1']);

        $this->loginAs($owner);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/categories/reorder", [
            'items' => [
                ['id' => $cat1->id, 'sort_order' => 1],
                ['id' => $cat2->id, 'sort_order' => 0],
            ],
        ]);

        $response->assertStatus(200);

        $product->refresh();
        $this->assertEquals(5, $product->position);
    }

    public function test_cross_restaurant_category_reorder_is_silently_ignored(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $ownerB = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $restaurantB = $this->createRestaurant($ownerB);
        $catB = $this->createCategory($restaurantB, ['slug' => 'crossB', 'sort_order' => 0]);

        $this->loginAs($ownerA);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurantA->slug}/categories/reorder", [
            'items' => [
                ['id' => $catB->id, 'sort_order' => 99],
            ],
        ]);

        $response->assertStatus(200);

        $catB->refresh();
        $this->assertEquals(0, $catB->sort_order, 'Cross-restaurant category should not be reordered');
    }

    public function test_owner_can_create_product(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);

        $this->loginAs($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/products", [
            'name' => 'New Product',
            'slug' => 'new-product',
            'price' => '9.99',
            'category_id' => $category->id,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'message' => 'Product created.',
            ]);

        $this->assertDatabaseHas('products', [
            'restaurant_id' => $restaurant->id,
            'name' => 'New Product',
        ]);
    }

    public function test_owner_can_update_product(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $this->loginAs($owner);

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/products/{$product->slug}", [
            'name' => 'Updated Product',
            'price' => '19.99',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Product updated.',
            ]);

        $product->refresh();
        $this->assertEquals('Updated Product', $product->name);
        $this->assertEquals('19.99', $product->price);
    }

    public function test_owner_can_delete_product(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $this->loginAs($owner);

        $response = $this->deleteJson("/api/v1/restaurants/{$restaurant->slug}/products/{$product->slug}");

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Product deleted.',
            ]);

        $this->assertSoftDeleted('products', [
            'id' => $product->id,
        ]);
    }
}
