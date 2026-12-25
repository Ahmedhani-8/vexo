<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Resources\Api\V1\Customer\PublicDeliveryZoneResource;
use App\Models\User;
use App\Support\Api\ApiResponse;

final class PublicDeliverySettingsController
{
    public function __invoke()
    {
        $deliveryUser = User::role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->orderBy('id')
            ->with(['deliveryZones' => fn ($query) => $query->where('is_active', true)->orderBy('name')])
            ->first();

        if ($deliveryUser === null) {
            return ApiResponse::success([
                'enable_takeaway' => false,
                'enable_delivery' => false,
                'zones' => [],
                'payment_methods' => [],
            ]);
        }

        return ApiResponse::success([
            'enable_takeaway' => (bool) $deliveryUser->delivery_takeaway_enabled,
            'enable_delivery' => (bool) $deliveryUser->delivery_delivery_enabled,
            'zones' => PublicDeliveryZoneResource::collection($deliveryUser->deliveryZones),
            'payment_methods' => collect([
                ['key' => 'bank_palestine', 'label' => 'بنك فلسطين', 'number' => $deliveryUser->payment_bank_palestine, 'enabled' => $deliveryUser->payment_bank_palestine_enabled],
                ['key' => 'palpay', 'label' => 'بال بي', 'number' => $deliveryUser->payment_palpay, 'enabled' => $deliveryUser->payment_palpay_enabled],
                ['key' => 'jawwal_pay', 'label' => 'جوال بي', 'number' => $deliveryUser->payment_jawwal_pay, 'enabled' => $deliveryUser->payment_jawwal_pay_enabled],
            ])->filter(fn (array $method): bool => (bool) $method['enabled'] && filled($method['number']))->values()->all(),
        ]);
    }
}
