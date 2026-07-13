<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class RestaurantSettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'locale' => $this->locale,
            'currency' => $this->currency,
            'timezone' => $this->timezone,
            'tax_rate' => $this->tax_rate,
            'service_charge_rate' => $this->service_charge_rate,
            'minimum_order_amount' => (float) $this->minimum_order_amount,
            'preparation_time_minutes' => (int) $this->preparation_time_minutes,
            'customer_notes_enabled' => (bool) $this->customer_notes_enabled,
            'primary_color' => $this->primary_color,
            'accept_orders' => (bool) $this->accept_orders,
            'accept_payments' => (bool) $this->accept_payments,
            'working_hours' => $this->working_hours,
        ];
    }
}
