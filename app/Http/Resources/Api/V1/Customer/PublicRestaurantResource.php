<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PublicRestaurantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $settings = $this->whenLoaded('settings');

        return [
            'id' => $this->id,
            'owner_user_id' => $this->owner_user_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'logo_path' => $this->logo_path,
            'logo_url' => $this->logo_url,
            'phone' => $this->phone,
            'payment_phone' => $settings?->payment_phone ?: $this->phone,
            'payment_methods' => $this->paymentMethods($settings),
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'country' => $this->country,
            'currency' => $this->currency,
            'timezone' => $this->timezone,
            'default_locale' => $this->default_locale,
            'is_active' => (bool) $this->is_active,
            'primary_color' => $settings?->primary_color ?? '#FF9408',
            'settings' => $settings ? [
                'id' => $settings->id,
                'restaurant_id' => $settings->restaurant_id,
                'locale' => $settings->locale,
                'currency' => $settings->currency,
                'timezone' => $settings->timezone,
                'tax_rate' => $settings->tax_rate,
                'service_charge_rate' => $settings->service_charge_rate,
                'minimum_order_amount' => (float) $settings->minimum_order_amount,
                'preparation_time_minutes' => (int) $settings->preparation_time_minutes,
                'customer_notes_enabled' => (bool) $settings->customer_notes_enabled,
                'primary_color' => $settings->primary_color,
                'accept_orders' => (bool) $settings->accept_orders,
                'accept_payments' => (bool) $settings->accept_payments,
                'payment_phone' => $settings->payment_phone,
                'payment_methods' => $this->paymentMethods($settings),
                'working_hours' => $settings->working_hours,
                'enable_takeaway' => (bool) $settings->enable_takeaway,
                'enable_delivery' => (bool) $settings->enable_delivery,
                'enable_surprise_me' => (bool) $settings->enable_surprise_me,
                'enable_offers' => (bool) $settings->enable_offers,
            ] : null,
        ];
    }

    private function paymentMethods($settings): array
    {
        $bankPalestine = $settings?->payment_bank_palestine ?: $settings?->payment_phone;

        return collect([
            ['key' => 'bank_palestine', 'label' => 'بنك فلسطين', 'number' => $bankPalestine, 'enabled' => $settings?->payment_bank_palestine_enabled],
            ['key' => 'palpay', 'label' => 'بال بي', 'number' => $settings?->payment_palpay, 'enabled' => $settings?->payment_palpay_enabled],
            ['key' => 'jawwal_pay', 'label' => 'جوال بي', 'number' => $settings?->payment_jawwal_pay, 'enabled' => $settings?->payment_jawwal_pay_enabled],
        ])->filter(fn (array $method): bool => filled($method['number']))->values()->all();
    }
}
