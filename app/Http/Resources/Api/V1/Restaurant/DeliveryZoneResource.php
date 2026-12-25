<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class DeliveryZoneResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'delivery_user_id' => $this->delivery_user_id,
            'name' => $this->name,
            'fee' => (float) $this->fee,
            'minimum_order_amount' => (float) $this->minimum_order_amount,
            'estimated_minutes' => $this->estimated_minutes !== null ? (int) $this->estimated_minutes : null,
            'is_active' => (bool) $this->is_active,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
