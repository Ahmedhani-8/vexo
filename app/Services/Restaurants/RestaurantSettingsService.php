<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\Restaurant;
use App\Models\RestaurantSetting;

final class RestaurantSettingsService
{
    public function show(Restaurant $restaurant): ?RestaurantSetting
    {
        return $restaurant->settings ?: $restaurant->settings()->create([
            'locale' => $restaurant->default_locale ?? 'en',
            'currency' => $restaurant->currency ?? 'USD',
            'timezone' => $restaurant->timezone ?? 'UTC',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'minimum_order_amount' => 0,
            'preparation_time_minutes' => 15,
            'customer_notes_enabled' => true,
            'primary_color' => '#0d9488',
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
        ]);
    }

    public function update(Restaurant $restaurant, array $data): RestaurantSetting
    {
        $settings = $restaurant->settings()->updateOrCreate(
            ['restaurant_id' => $restaurant->id],
            $data
        );

        return $settings->refresh();
    }
}
