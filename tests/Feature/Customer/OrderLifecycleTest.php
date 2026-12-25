<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\Order;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class OrderLifecycleTest extends TestCase
{
    use CreatesTestData;

    public function test_store_creates_pending_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $category = $this->createCategory($restaurant);
        $product = $this->createProduct($restaurant, $category, ['price' => '10.00']);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'message' => 'Order created.',
            ])
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'order_number',
                    'order_status',
                    'payment_status',
                    'total',
                ],
            ]);

        $this->assertDatabaseHas('orders', [
            'restaurant_id' => $restaurant->id,
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
        ]);
    }

    public function test_store_validates_required_fields(): void
    {
        $restaurant = $this->createRestaurant();

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['customer_name', 'phone', 'table_token', 'items']);
    }

    public function test_store_validates_table_belongs_to_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $tableB = $this->createDiningTable($restaurantB);
        $category = $this->createCategory($restaurantA);
        $product = $this->createProduct($restaurantA, $category);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurantA->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $tableB->qr_token,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['table_token']);
    }

    public function test_show_returns_order(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->getJson("/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}");

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Order retrieved.',
                'data' => [
                    'order_number' => $order->order_number,
                ],
            ]);
    }

    public function test_show_returns_404_for_wrong_restaurant(): void
    {
        $restaurantA = $this->createRestaurant();
        $restaurantB = $this->createRestaurant();
        $table = $this->createDiningTable($restaurantA);
        $order = $this->createOrder($restaurantA, $table);

        $response = $this->getJson("/api/v1/public/restaurants/{$restaurantB->slug}/orders/{$order->order_number}");

        $response->assertStatus(404);
    }

    public function test_order_status_workflow_valid_transitions(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_PENDING,
        ]);

        $owner = $restaurant->owner;
        $this->loginAs($owner);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders/{$order->order_number}/status", [
            'status' => Order::STATUS_CONFIRMED,
        ]);

        $response->assertStatus(200);

        $order->refresh();
        $this->assertEquals(Order::STATUS_CONFIRMED, $order->order_status);
    }

    public function test_order_status_workflow_invalid_transition(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_COMPLETED,
        ]);

        $owner = $restaurant->owner;
        $this->loginAs($owner);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/cashier/orders/{$order->order_number}/status", [
            'status' => Order::STATUS_PENDING,
        ]);

        $response->assertStatus(422);
    }

    public function test_cancelled_order_rejects_payment(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);
        $order = $this->createOrder($restaurant, $table, [
            'order_status' => Order::STATUS_CANCELLED,
        ]);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}/payments/mock/initialize");

        $response->assertStatus(409);
    }

    public function test_order_number_is_unique_format(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant);

        $response = $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/orders", [
            'customer_name' => 'John Doe',
            'phone' => '+1234567890',
            'table_token' => $table->qr_token,
            'items' => [
                ['product_id' => $this->createProduct($restaurant)->id, 'quantity' => 1],
            ],
        ]);

        $response->assertStatus(201);

        $orderNumber = $response->json('data.order_number');
        $this->assertMatchesRegularExpression('/^ORD-\d{8}-[A-Z0-9]{6}$/', $orderNumber);
    }
}
