<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RestaurantSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'locale',
        'currency',
        'timezone',
        'tax_rate',
        'service_charge_rate',
        'minimum_order_amount',
        'preparation_time_minutes',
        'customer_notes_enabled',
        'primary_color',
        'accept_orders',
        'accept_payments',
        'payment_phone',
        'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
        'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
        'working_hours',
        'enable_waiter_call',
        'enable_bill_request',
        'enable_takeaway',
        'enable_delivery',
        'minimum_delivery_order',
        'estimated_delivery_time',
        'delivery_notes_enabled',
        'delivery_payment_cash_enabled',
        'delivery_payment_online_enabled',
        'enable_surprise_me',
        'enable_offers',
        'enable_vexo_buddy',
        'late_night_enabled', 'late_night_manual_active', 'late_night_start_time', 'late_night_end_time',
    ];

    protected $casts = [
        'tax_rate' => 'decimal:2',
        'service_charge_rate' => 'decimal:2',
        'minimum_order_amount' => 'decimal:2',
        'preparation_time_minutes' => 'integer',
        'customer_notes_enabled' => 'boolean',
        'accept_orders' => 'boolean',
        'accept_payments' => 'boolean',
        'working_hours' => 'array',
        'enable_waiter_call' => 'boolean',
        'enable_bill_request' => 'boolean',
        'enable_takeaway' => 'boolean',
        'enable_delivery' => 'boolean',
        'minimum_delivery_order' => 'decimal:2',
        'estimated_delivery_time' => 'integer',
        'delivery_notes_enabled' => 'boolean',
        'delivery_payment_cash_enabled' => 'boolean',
        'delivery_payment_online_enabled' => 'boolean',
        'payment_bank_palestine_enabled' => 'boolean',
        'payment_palpay_enabled' => 'boolean',
        'payment_jawwal_pay_enabled' => 'boolean',
        'enable_surprise_me' => 'boolean',
        'enable_offers' => 'boolean',
        'enable_vexo_buddy' => 'boolean',
        'late_night_enabled' => 'boolean',
        'late_night_manual_active' => 'boolean',
    ];

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }
}
