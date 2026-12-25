<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Customer\PublicDeliveryZoneResource;
use App\Models\User;
use App\Support\Api\ApiResponse;

final class PublicDeliveryZoneController extends Controller
{
    public function index()
    {
        $deliveryUser = User::role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->orderBy('id')
            ->first();

        if ($deliveryUser === null) {
            return ApiResponse::success([]);
        }

        $zones = $deliveryUser->deliveryZones()
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return ApiResponse::success(PublicDeliveryZoneResource::collection($zones));
    }
}
