<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use App\Models\RestaurantOffer;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

final class RestaurantOfferTest extends TestCase
{
    use CreatesTestData;

    private function payload($product, array $overrides = []): array
    {
        return array_merge([
            'name' => 'Family Meal',
            'description' => 'Family combo',
            'offer_price' => '50.00',
            'is_active' => true,
            'is_featured' => true,
            'include_in_surprise_me' => true,
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ], $overrides);
    }

    public function test_owner_creates_edits_disables_and_deletes_offer_with_decimal_price(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $product = $this->createProduct($restaurant);
        $this->actingAs($owner, 'web');

        $id = $this->postJson("/api/v1/restaurants/$restaurant->slug/offers", $this->payload($product))
            ->assertCreated()->assertJsonPath('data.offer_price', '50.00')->json('data.id');
        $this->putJson("/api/v1/restaurants/$restaurant->slug/offers/$id", $this->payload($product, [
            'name' => 'Edited', 'is_active' => false,
        ]))->assertOk()->assertJsonPath('data.is_active', false);
        $this->deleteJson("/api/v1/restaurants/$restaurant->slug/offers/$id")->assertOk();

        $this->assertSoftDeleted('restaurant_offers', ['id' => $id]);
    }

    public function test_cross_restaurant_product_and_offer_access_are_blocked(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);
        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);
        $productB = $this->createProduct($restaurantB);
        $offerB = RestaurantOffer::create([
            'restaurant_id' => $restaurantB->id, 'name' => 'B', 'offer_price' => '10', 'is_active' => true,
        ]);
        $this->actingAs($ownerA, 'web');

        $this->postJson("/api/v1/restaurants/$restaurantA->slug/offers", $this->payload($productB))->assertUnprocessable();
        $this->putJson(
            "/api/v1/restaurants/$restaurantA->slug/offers/$offerB->id",
            $this->payload($this->createProduct($restaurantA))
        )->assertNotFound();
    }

    public function test_public_visibility_respects_dates_activity_and_product_availability(): void
    {
        $restaurant = $this->createRestaurant();
        $product = $this->createProduct($restaurant);
        $offer = RestaurantOffer::create([
            'restaurant_id' => $restaurant->id, 'name' => 'Live', 'offer_price' => '10', 'is_active' => true,
        ]);
        $offer->items()->create(['product_id' => $product->id, 'quantity' => 1]);

        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/offers")->assertJsonCount(1, 'data');
        $offer->update(['starts_at' => now()->addDay()]);
        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/offers")->assertJsonCount(0, 'data');
        $offer->update(['starts_at' => null, 'ends_at' => now()->subDay()]);
        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/offers")->assertJsonCount(0, 'data');
        $offer->update(['ends_at' => null, 'is_active' => false]);
        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/offers")->assertJsonCount(0, 'data');
        $offer->update(['is_active' => true]);
        $product->update(['is_available' => false]);
        $this->getJson("/api/v1/public/restaurants/$restaurant->slug/offers")->assertJsonCount(0, 'data');
    }

    public function test_checkout_uses_final_price_snapshots_without_double_counting_components(): void
    {
        $restaurant = $this->createRestaurant();
        $restaurant->settings()->update(['enable_offers' => true]);
        $table = $this->createDiningTable($restaurant);
        $product = $this->createProduct($restaurant, ['name' => 'Shawarma', 'price' => '40.00']);
        $offer = RestaurantOffer::create([
            'restaurant_id' => $restaurant->id, 'name' => 'Family', 'offer_price' => '50.00', 'is_active' => true,
        ]);
        $offer->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        $response = $this->postJson("/api/v1/public/restaurants/$restaurant->slug/orders", [
            'customer_name' => 'A', 'phone' => '0591234567', 'table_token' => $table->qr_token,
            'items' => [['offer_id' => $offer->id, 'quantity' => 2]],
        ])->assertCreated()->assertJsonPath('data.subtotal', '100.00');
        $item = $response->json('data.items.0');
        $this->assertSame('Family', $item['offer_name_snapshot']);
        $this->assertSame(2, $item['offer_items_snapshot'][0]['quantity']);

        $offer->update(['name' => 'Changed', 'offer_price' => '1.00']);
        $this->assertDatabaseHas('order_items', [
            'offer_name_snapshot' => 'Family', 'unit_price_snapshot' => '50.00', 'line_total' => '100.00',
        ]);

    }

    public function test_surprise_returns_eligible_offer_and_respects_offer_flags(): void
    {
        $restaurant = $this->createRestaurant();
        $product = $this->createProduct($restaurant, ['price' => '30.00']);
        $offer = RestaurantOffer::create([
            'restaurant_id' => $restaurant->id, 'name' => 'Surprise Deal', 'offer_price' => '20',
            'is_active' => true, 'include_in_surprise_me' => true,
        ]);
        $offer->items()->create(['product_id' => $product->id, 'quantity' => 1]);
        $restaurant->settings()->update(['enable_surprise_me' => true]);

        $this->postJson("/api/v1/public/restaurants/$restaurant->slug/surprise", ['budget' => 20])
            ->assertOk()->assertJsonPath('data.type', 'offer');
        $offer->update(['include_in_surprise_me' => false]);
        $this->postJson("/api/v1/public/restaurants/$restaurant->slug/surprise", ['budget' => 20])
            ->assertOk()->assertJsonPath('data', null);
        $offer->update(['include_in_surprise_me' => true]);
        $this->postJson("/api/v1/public/restaurants/$restaurant->slug/surprise", ['budget' => 20])
            ->assertOk()->assertJsonPath('data.type', 'offer');
    }
}
