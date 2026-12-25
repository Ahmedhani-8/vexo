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
            'payment_phone' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_bank_palestine' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_palpay' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_jawwal_pay' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_bank_palestine_enabled' => ['sometimes', 'boolean'],
            'payment_palpay_enabled' => ['sometimes', 'boolean'],
            'payment_jawwal_pay_enabled' => ['sometimes', 'boolean'],
            'enable_takeaway' => ['sometimes', 'boolean'],
            'enable_delivery' => ['sometimes', 'boolean'],
            'enable_surprise_me' => ['sometimes', 'boolean'],
            'minimum_delivery_order' => ['sometimes', 'required', 'numeric', 'min:0'],
            'estimated_delivery_time' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'delivery_notes_enabled' => ['sometimes', 'boolean'],
            'delivery_payment_cash_enabled' => ['sometimes', 'boolean'],
            'delivery_payment_online_enabled' => ['sometimes', 'boolean'],
            'working_hours' => ['sometimes', 'nullable', 'array'],
        ];
    }
}
