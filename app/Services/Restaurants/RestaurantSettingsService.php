<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use Illuminate\Validation\ValidationException;

final class RestaurantSettingsService
{
    public function show(Restaurant $restaurant): ?RestaurantSetting
    {
        return $restaurant->settings ?: $restaurant->settings()->create([
            'locale' => $restaurant->default_locale ?? 'en',
            'currency' => 'ILS',
            'timezone' => $restaurant->timezone ?? 'Asia/Gaza',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'minimum_order_amount' => 0,
            'preparation_time_minutes' => 15,
            'customer_notes_enabled' => true,
            'primary_color' => '#FF9408',
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
            'enable_waiter_call' => false,
            'enable_bill_request' => false,
            'enable_takeaway' => false,
            'enable_delivery' => false,
            'minimum_delivery_order' => 0,
            'estimated_delivery_time' => null,
            'delivery_notes_enabled' => true,
            'delivery_payment_cash_enabled' => true,
            'delivery_payment_online_enabled' => true,
            'enable_surprise_me' => false,
            'enable_offers' => false,
            'enable_vexo_buddy' => false,
            'payment_bank_palestine_enabled' => false,
            'payment_palpay_enabled' => false,
            'payment_jawwal_pay_enabled' => false,
        ]);
    }

    public function update(Restaurant $restaurant, array $data): RestaurantSetting
    {
        $current = $this->show($restaurant);
        $merged = array_merge($current?->only([
            'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
            'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
        ]) ?? [], $data);
        $enabled = [
            'payment_bank_palestine_enabled',
            'payment_palpay_enabled',
            'payment_jawwal_pay_enabled',
        ];
        $paymentFieldsTouched = collect(array_keys($data))->intersect([
            'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
            ...$enabled,
        ])->isNotEmpty();
        if ($paymentFieldsTouched && ! collect($enabled)->contains(fn (string $key): bool => (bool) ($merged[$key] ?? false))) {
            throw ValidationException::withMessages([
                'payment_methods' => 'At least one payment number must be enabled.',
            ]);
        }

        $settings = $restaurant->settings()->updateOrCreate(
            ['restaurant_id' => $restaurant->id],
            $data
        );

        return $settings->refresh();
    }
}
