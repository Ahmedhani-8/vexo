<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\RestaurantOffer;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

final class SurpriseRecommendationTest extends TestCase
{
    use CreatesTestData;

    public function test_disabled_feature_is_not_available(): void
    {
        $restaurant = $this->createRestaurant();

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertNotFound();
    }

    public function test_returns_an_enabled_offer_marked_for_surprise_me(): void
    {
        $restaurant = $this->enabledRestaurant();
        $product = $this->createProduct($restaurant);
        $offer = $this->createOffer($restaurant, $product);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertOk()
            ->assertJsonPath('data.type', 'offer')
            ->assertJsonPath('data.offer.id', $offer->id)
            ->assertJsonPath('data.offer.offer_price', '20.00');
    }

    public function test_disabled_or_excluded_offers_are_not_returned(): void
    {
        $restaurant = $this->enabledRestaurant();
        $product = $this->createProduct($restaurant);
        $excluded = $this->createOffer($restaurant, $product, [
            'is_active' => false,
            'include_in_surprise_me' => true,
        ]);
        $included = $this->createOffer($restaurant, $product, [
            'include_in_surprise_me' => true,
        ]);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertOk()
            ->assertJsonPath('data.offer.id', $included->id)
            ->assertJsonMissing(['id' => $excluded->id]);

        $included->update(['include_in_surprise_me' => false]);
        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertOk()
            ->assertJsonPath('data', null);
    }

    public function test_offers_from_another_restaurant_are_never_returned(): void
    {
        $restaurant = $this->enabledRestaurant();
        $other = $this->enabledRestaurant();
        $otherProduct = $this->createProduct($other);
        $otherOffer = $this->createOffer($other, $otherProduct);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertOk()
            ->assertJsonPath('data', null)
            ->assertJsonMissing(['id' => $otherOffer->id]);
    }

    public function test_invalid_offer_contents_are_excluded(): void
    {
        $restaurant = $this->enabledRestaurant();
        $product = $this->createProduct($restaurant, null, ['is_available' => false]);
        $this->createOffer($restaurant, $product);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/surprise")
            ->assertOk()
            ->assertJsonPath('data', null);
    }

    public function test_qr_context_exposes_the_canonical_surprise_me_flag(): void
    {
        $restaurant = $this->enabledRestaurant();
        $table = $this->createDiningTable($restaurant);

        $this->getJson("/api/v1/public/q/{$table->qr_token}")
            ->assertOk()
            ->assertJsonPath('data.restaurant.settings.enable_surprise_me', true);
    }

    private function enabledRestaurant()
    {
        $restaurant = $this->createRestaurant();
        $restaurant->settings()->update(['enable_surprise_me' => true]);

        return $restaurant->refresh();
    }

    private function createOffer($restaurant, $product, array $overrides = []): RestaurantOffer
    {
        $offer = RestaurantOffer::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'name' => 'Surprise Deal',
            'description' => 'A surprise offer',
            'offer_price' => '20.00',
            'is_active' => true,
            'include_in_surprise_me' => true,
        ], $overrides));

        $offer->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        return $offer->load('items.product.category');
    }
}
