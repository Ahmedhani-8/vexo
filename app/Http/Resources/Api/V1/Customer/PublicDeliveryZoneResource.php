<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PublicDeliveryZoneResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'fee' => (float) $this->fee,
            'minimum_order_amount' => (float) $this->minimum_order_amount,
            'estimated_minutes' => $this->estimated_minutes !== null ? (int) $this->estimated_minutes : null,
        ];
    }
}
