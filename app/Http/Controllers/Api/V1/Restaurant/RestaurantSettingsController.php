<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\UpdateRestaurantSettingsRequest;
use App\Http\Resources\Api\V1\Restaurant\RestaurantSettingResource;
use App\Models\Restaurant;
use App\Services\Restaurants\RestaurantSettingsService;
use App\Support\Api\ApiResponse;

final class RestaurantSettingsController extends Controller
{
    public function __construct(private readonly RestaurantSettingsService $settings)
    {
    }

    public function show(Restaurant $restaurant)
    {
        $this->authorize('manageSettings', $restaurant);

        return ApiResponse::success(
            RestaurantSettingResource::make($this->settings->show($restaurant)),
            'Restaurant settings retrieved.'
        );
    }

    public function update(UpdateRestaurantSettingsRequest $request, Restaurant $restaurant)
    {
        $this->authorize('manageSettings', $restaurant);

        $setting = $this->settings->update($restaurant, $request->validated());

        return ApiResponse::success(
            RestaurantSettingResource::make($setting),
            'Restaurant settings updated.'
        );
    }
}
