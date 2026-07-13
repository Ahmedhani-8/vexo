<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;

final class UpdateRestaurantSettingsRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'locale' => ['sometimes', 'required', 'string', 'max:10', 'in:en,ar'],
            'currency' => ['sometimes', 'required', 'string', 'size:3'],
            'timezone' => ['sometimes', 'required', 'string', 'max:100'],
            'tax_rate' => ['sometimes', 'required', 'numeric', 'min:0', 'max:100'],
            'service_charge_rate' => ['sometimes', 'required', 'numeric', 'min:0', 'max:100'],
            'minimum_order_amount' => ['sometimes', 'required', 'numeric', 'min:0'],
            'preparation_time_minutes' => ['sometimes', 'required', 'integer', 'min:1', 'max:240'],
            'customer_notes_enabled' => ['sometimes', 'boolean'],
            'primary_color' => ['sometimes', 'required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'accept_orders' => ['sometimes', 'boolean'],
            'accept_payments' => ['sometimes', 'boolean'],
            'working_hours' => ['sometimes', 'nullable', 'array'],
        ];
    }
}
