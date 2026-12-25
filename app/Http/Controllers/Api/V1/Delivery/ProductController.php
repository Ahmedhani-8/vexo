<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class ProductController extends Controller
{
    public function __invoke(Request $request)
    {
        abort_unless($request->user()->hasRole('delivery'), 403);

        $products = Restaurant::query()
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
                            'restaurant_name' => $restaurant->name,
                            'product_name' => $product?->name,
                            'description' => $product?->description,
                            'image_url' => $image ? asset('storage/'.$image->path) : null,
                            'discounted_price' => $deal->discountedPrice(),
                            'discount_percentage' => $deal->discount_percentage,
                            'available_quantity' => $deal->available_quantity,
                            'remaining_quantity' => $deal->remaining_quantity,
                        ];
                    });
            })->values();

        return ApiResponse::success($products);
    }
}
