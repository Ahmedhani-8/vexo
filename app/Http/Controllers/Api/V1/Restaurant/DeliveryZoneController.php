<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\StoreDeliveryZoneRequest;
use App\Http\Requests\Api\V1\Restaurant\UpdateDeliveryZoneRequest;
use App\Http\Resources\Api\V1\Restaurant\DeliveryZoneResource;
use App\Models\DeliveryZone;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;

final class DeliveryZoneController extends Controller
{
    public function index(Restaurant $restaurant)
    {
        $this->authorize('manageSettings', $restaurant);

        return ApiResponse::success(
            DeliveryZoneResource::collection($restaurant->deliveryZones()->orderBy('name')->get())
        );
    }

    public function store(StoreDeliveryZoneRequest $request, Restaurant $restaurant)
    {
        $this->authorize('manageSettings', $restaurant);

        $zone = $restaurant->deliveryZones()->create($request->validated());

        return ApiResponse::success(
            DeliveryZoneResource::make($zone),
            'Delivery zone created.',
            201
        );
    }

    public function update(UpdateDeliveryZoneRequest $request, Restaurant $restaurant, DeliveryZone $delivery_zone)
    {
        $this->authorize('manageSettings', $restaurant);

        abort_unless($delivery_zone->restaurant_id === $restaurant->id, 404);
        $delivery_zone->update($request->validated());

        return ApiResponse::success(
            DeliveryZoneResource::make($delivery_zone->refresh()),
            'Delivery zone updated.'
        );
    }

    public function destroy(Restaurant $restaurant, DeliveryZone $delivery_zone)
    {
        $this->authorize('manageSettings', $restaurant);

        abort_unless($delivery_zone->restaurant_id === $restaurant->id, 404);
        $delivery_zone->delete();

        return ApiResponse::success(null, 'Delivery zone deleted.');
    }
}
