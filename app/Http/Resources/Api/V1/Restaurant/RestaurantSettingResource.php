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
            'payment_phone' => $this->payment_phone,
            'payment_bank_palestine' => $this->payment_bank_palestine,
            'payment_palpay' => $this->payment_palpay,
            'payment_jawwal_pay' => $this->payment_jawwal_pay,
            'payment_bank_palestine_enabled' => (bool) $this->payment_bank_palestine_enabled,
            'payment_palpay_enabled' => (bool) $this->payment_palpay_enabled,
            'payment_jawwal_pay_enabled' => (bool) $this->payment_jawwal_pay_enabled,
            'working_hours' => $this->working_hours,
            'enable_takeaway' => (bool) $this->enable_takeaway,
            'enable_delivery' => (bool) $this->enable_delivery,
            'enable_surprise_me' => (bool) $this->enable_surprise_me,
            'enable_offers' => (bool) $this->enable_offers,
            'late_night_enabled' => (bool) $this->late_night_enabled,
            'late_night_manual_active' => (bool) $this->late_night_manual_active,
            'late_night_start_time' => $this->late_night_start_time,
            'late_night_end_time' => $this->late_night_end_time,
            'minimum_delivery_order' => (float) $this->minimum_delivery_order,
            'estimated_delivery_time' => $this->estimated_delivery_time !== null ? (int) $this->estimated_delivery_time : null,
            'delivery_notes_enabled' => (bool) $this->delivery_notes_enabled,
            'delivery_payment_cash_enabled' => (bool) $this->delivery_payment_cash_enabled,
            'delivery_payment_online_enabled' => (bool) $this->delivery_payment_online_enabled,
        ];
    }
}
