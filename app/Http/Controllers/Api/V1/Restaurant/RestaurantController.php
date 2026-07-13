<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\StoreRestaurantRequest;
use App\Http\Requests\Api\V1\Restaurant\UpdateRestaurantRequest;
use App\Http\Resources\Api\V1\Restaurant\RestaurantResource;
use App\Models\Restaurant;
use App\Services\Restaurants\RestaurantService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RestaurantController extends Controller
{
    public function __construct(private readonly RestaurantService $restaurants)
    {
    }

    public function index(Request $request)
    {
        $this->authorize('viewAny', Restaurant::class);

        $restaurants = $this->restaurants->paginate($request->user(), $request->only(['search', 'per_page']));

        return ApiResponse::paginate(
            RestaurantResource::collection($restaurants)->resolve($request),
            $restaurants,
            'Restaurants retrieved.'
        );
    }

    public function store(StoreRestaurantRequest $request)
    {
        $this->authorize('create', Restaurant::class);

        $restaurant = $this->restaurants->create([
            ...$request->validated(),
            'owner_user_id' => $request->input('owner_user_id', $request->user()->id),
        ]);

        return ApiResponse::success(
            RestaurantResource::make($restaurant->load('settings')),
            'Restaurant created.',
            Response::HTTP_CREATED
        );
    }

    public function show(Restaurant $restaurant)
    {
        $this->authorize('view', $restaurant);

        return ApiResponse::success(
            RestaurantResource::make($restaurant->load('settings')),
            'Restaurant retrieved.'
        );
    }

    public function update(UpdateRestaurantRequest $request, Restaurant $restaurant)
    {
        $this->authorize('update', $restaurant);

        $restaurant = $this->restaurants->update($restaurant, $request->validated());

        return ApiResponse::success(
            RestaurantResource::make($restaurant->load('settings')),
            'Restaurant updated.'
        );
    }

    public function destroy(Restaurant $restaurant)
    {
        $this->authorize('delete', $restaurant);

        $this->restaurants->delete($restaurant);

        return ApiResponse::success(null, 'Restaurant deleted.');
    }
}
