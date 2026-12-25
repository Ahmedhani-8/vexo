<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Restaurant\LateNightDealResource;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class PublicLateNightDealController extends Controller
{
    public function __invoke(Request $request, Restaurant $restaurant)
    {
        $now = now();
        $deals = $restaurant->lateNightDeals()->with(['product.images', 'restaurant.settings'])->get()->filter(fn ($deal) => $deal->isEligible($now))->values();
        return ApiResponse::success(LateNightDealResource::collection($deals)->resolve($request));
    }
}
