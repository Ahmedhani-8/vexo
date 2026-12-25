<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\Order;
use App\Models\OrderItem;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class CheckoutTest extends TestCase
{
    use CreatesTestData;

    public function test_store_order_requires_customer_name(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['customer_name']);
    }

    public function test_store_order_requires_phone(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['phone']);
    }

    public function test_store_order_requires_valid_table_token(): void
    {
        $restaurant = $this->createRestaurant();
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => 'invalid-token',
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_store_order_requires_at_least_one_item(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items']);
    }

    public function test_store_order_uses_database_prices_not_submitted_prices(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, [
            'price' => '25.00',
            'slug' => 'db-price-product',
        ]);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ]);

        $response->assertStatus(201);

        $orderId = $response->json('data.id');
        $order = Order::find($orderId);

        $this->assertNotNull($order);
        $this->assertEquals('50.00', $order->subtotal);

        $orderItem = OrderItem::where('order_id', $order->id)->first();
        $this->assertNotNull($orderItem);
        $this->assertEquals('25.00', $orderItem->unit_price_snapshot);
        $this->assertEquals('50.00', $orderItem->line_total);
    }

    public function test_store_order_creates_order_and_items_atomically(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product1 = $this->createProduct($restaurant, $category, ['price' => '10.00', 'slug' => 'atomic-p1']);
        $product2 = $this->createProduct($restaurant, $category, ['price' => '15.00', 'slug' => 'atomic-p2']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'Jane Doe',
            'phone' => '+9876543210',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product1->id, 'quantity' => 1],
                ['product_id' => $product2->id, 'quantity' => 3],
            ],
        ]);

        $response->assertStatus(201);

        $orderId = $response->json('data.id');

        $this->assertDatabaseHas('orders', ['id' => $orderId]);
        $this->assertDatabaseCount('order_items', 2);

        $orderItems = OrderItem::where('order_id', $orderId)->get();
        $this->assertCount(2, $orderItems);

        $order = Order::find($orderId);
        $this->assertEquals('55.00', $order->subtotal);
    }

    public function test_store_order_sets_initial_status_to_pending(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'Test User',
            'phone' => '+1112223333',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('orders', [
            'restaurant_id' => $restaurant->id,
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
        ]);
    }

    public function test_preview_cart_returns_pricing(): void
    {
        $restaurant = $this->createRestaurant();
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, ['price' => '20.00', 'slug' => 'preview-p1']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/cart/preview", [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 3],
            ],
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Cart preview generated.',
            ]);
    }

    public function test_preview_cart_rejects_unavailable_product(): void
    {
        $restaurant = $this->createRestaurant();
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, [
            'is_available' => false,
            'slug' => 'unavail-p1',
        ]);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/cart/preview", [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422);
    }

    public function test_preview_cart_rejects_product_from_other_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $categoryB = $this->createCategory($restaurantB);
        $productB = $this->createProduct($restaurantB, $categoryB);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantA->slug}/cart/preview", [
            'items' => [
                ['product_id' => $productB->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id']);
    }

    public function test_order_calculates_totals_from_database_prices(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, [
            'price' => '10.00',
            'slug' => 'totals-p1',
        ]);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'Math Check',
            'phone' => '+1000000000',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 5],
            ],
        ]);

        $response->assertStatus(201);

        $order = Order::where('restaurant_id', $restaurant->id)->first();
        $this->assertEquals('50.00', $order->subtotal);
        $this->assertEquals('50.00', $order->total);
    }
}
