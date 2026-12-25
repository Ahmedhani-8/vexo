<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

final class RestaurantFeedController extends Controller
{
    public function index(): JsonResponse
    {
        $restaurants = Restaurant::query()
            ->standardRestaurants()
            ->where('is_active', true)
            ->whereHas('settings', function (Builder $query): void {
                $query->where('accept_orders', true)
                    ->where(function (Builder $orderingQuery): void {
                        $orderingQuery
                            ->where('enable_takeaway', true)
                            ->orWhere('enable_delivery', true);
                    });
            })
            ->with('settings:id,restaurant_id,enable_takeaway,enable_delivery')
            ->orderBy('name')
            ->get()
            ->map(fn (Restaurant $restaurant): array => [
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'slug' => $restaurant->slug,
                'logo_url' => $restaurant->logo_url,
                'city' => $restaurant->city,
                'enable_takeaway' => (bool) $restaurant->settings?->enable_takeaway,
                'enable_delivery' => (bool) $restaurant->settings?->enable_delivery,
            ]);

        return ApiResponse::success($restaurants->values()->all(), 'Restaurants with online ordering retrieved.');
    }
}
