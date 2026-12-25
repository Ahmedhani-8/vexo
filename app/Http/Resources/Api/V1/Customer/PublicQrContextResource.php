<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PublicQrContextResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $restaurant = $this['restaurant'];
        return [
            // QR and public menu sessions must share one canonical restaurant contract.
            'restaurant' => PublicRestaurantResource::make($restaurant)->resolve($request),
            'table' => [
                'id' => $this['table']->id,
                'restaurant_id' => $this['table']->restaurant_id,
                'name' => $this['table']->name,
                'table_number' => $this['table']->table_number,
                'capacity' => $this['table']->capacity,
                'status' => $this['table']->status,
                'qr_token' => $this['table']->qr_token,
                'is_active' => $this['table']->is_active,
            ],
        ];
    }
}
