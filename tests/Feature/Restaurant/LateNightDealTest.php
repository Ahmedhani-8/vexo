<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use App\Models\LateNightDeal;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

final class LateNightDealTest extends TestCase
{
    use CreatesTestData;

    public function test_owner_creates_deal_and_public_menu_uses_discounted_price(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $restaurant->settings()->update(['late_night_enabled' => true, 'late_night_manual_active' => true]);
        $product = $this->createProduct($restaurant, null, ['price' => '20.00']);
        $this->actingAs($owner, 'web');

        $deal = $this->postJson("/api/v1/restaurants/$restaurant->slug/late-night-deals", [
            'product_id' => $product->id, 'discount_percentage' => 50, 'available_quantity' => 3, 'is_active' => true,
        ])->assertCreated()->assertJsonPath('data.discounted_price', '10.00')->json('data');

        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/late-night-deals")
            ->assertOk()->assertJsonPath('data.0.id', $deal['id'])->assertJsonPath('data.0.discounted_price', '10.00');
    }

    public function test_checkout_reserves_quantity_and_uses_server_discount(): void
    {
        $restaurant = $this->createRestaurant();
        $restaurant->settings()->update(['late_night_enabled' => true, 'late_night_manual_active' => true]);
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, null, ['price' => '30.00']);
        $deal = LateNightDeal::create([
            'restaurant_id' => $restaurant->id, 'product_id' => $product->id, 'discount_percentage' => 60,
            'available_quantity' => 2, 'remaining_quantity' => 2, 'is_active' => true,
        ]);

        $this->postJson("/api/v1/public/restaurants/$restaurant->slug/orders", [
            'customer_name' => 'A', 'phone' => '0591234567', 'table_token' => $table->qr_token,
            'items' => [['late_night_deal_id' => $deal->id, 'quantity' => 1]],
        ])->assertCreated()->assertJsonPath('data.subtotal', '12.00');

        $this->assertDatabaseHas('late_night_deals', ['id' => $deal->id, 'remaining_quantity' => 1]);
    }

    public function test_owner_sees_late_night_item_when_order_belongs_to_another_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $productA = $this->createProduct($restaurantA, null, ['price' => '10.00']);
        $productB = $this->createProduct($restaurantB, null, ['price' => '20.00']);
        $order = $this->createOrder($restaurantA, null, ['is_late_night' => true]);
        $this->createOrderItem($restaurantA, $order, $productA, ['quantity' => 1, 'line_total' => '10.00']);
        $this->createOrderItem($restaurantB, $order, $productB, ['quantity' => 1, 'line_total' => '20.00']);

        $this->actingAs($ownerB, 'web')
            ->getJson("/api/v1/restaurants/$restaurantB->slug/late-night-deals/orders")
            ->assertOk()
            ->assertJsonPath('data.total_orders', 1)
            ->assertJsonPath('data.orders.0.items.0.product_name', $productB->name)
            ->assertJsonPath('data.orders.0.total', 20);
    }
}
