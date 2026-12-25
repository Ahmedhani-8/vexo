<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Customer\PublicCategoryResource;
use App\Http\Resources\Api\V1\Customer\PublicProductResource;
use App\Http\Resources\Api\V1\Customer\PublicQrContextResource;
use App\Http\Resources\Api\V1\Customer\PublicRestaurantResource;
use App\Models\Product;
use App\Models\Restaurant;
use App\Services\Customer\PublicMenuService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class MenuController extends Controller
{
    public function __construct(private readonly PublicMenuService $menu) {}

    public function resolveTable(string $token)
    {
        return ApiResponse::success(
            PublicQrContextResource::make($this->menu->resolveContext($token)),
            'Restaurant context resolved.'
        );
    }

    public function show(Restaurant $restaurant)
    {
        $menu = $this->menu->menu($restaurant);

        return ApiResponse::success([
            'restaurant' => PublicRestaurantResource::make($menu['restaurant'])->resolve(request()),
            'categories' => PublicCategoryResource::collection($menu['categories'])->resolve(request()),
            'products' => PublicProductResource::collection($menu['products'])->resolve(request()),
        ], 'Menu loaded.');
    }

    public function categories(Restaurant $restaurant)
    {
        return ApiResponse::success(
            PublicCategoryResource::collection($this->menu->categories($restaurant))->resolve(request()),
            'Categories loaded.'
        );
    }

    public function products(Request $request, Restaurant $restaurant)
    {
        $products = $this->menu->products($restaurant, $request->only(['search', 'category_id']));

        return ApiResponse::success(
            PublicProductResource::collection($products)->resolve($request),
            'Products loaded.'
        );
    }

    public function product(Restaurant $restaurant, Product $product)
    {
        return ApiResponse::success(
            new PublicProductResource($this->menu->product($restaurant, $product)),
            'Product loaded.'
        );
    }
}
