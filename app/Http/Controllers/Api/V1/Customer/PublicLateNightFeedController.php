<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class PublicLateNightFeedController
{
    public function __invoke(Request $request)
    {
        $deals = Restaurant::query()
            ->where('is_active', true)
            ->with(['settings', 'lateNightDeals.product.images'])
            ->get()
            ->flatMap(function (Restaurant $restaurant) {
                return $restaurant->lateNightDeals
                    ->filter(fn ($deal) => $deal->isEligible(now()))
                    ->map(function ($deal) use ($restaurant): array {
                        $product = $deal->product;
                        $image = $product?->images?->firstWhere('is_primary', true) ?? $product?->images?->first();

                        return [
                            'id' => $deal->id,
                            'restaurant_slug' => $restaurant->slug,
                            'restaurant_name' => $restaurant->name,
                            'product_name' => $product?->name,
                            'product_description' => $product?->description,
                            'image_url' => $image ? asset('storage/'.$image->path) : null,
                            'original_price' => $product?->price,
                            'discount_percentage' => $deal->discount_percentage,
                            'discounted_price' => $product ? $deal->discountedPrice() : null,
                            'remaining_quantity' => $deal->remaining_quantity,
                        ];
                    });
            })
            ->values();

        return ApiResponse::success($deals);
    }
}
