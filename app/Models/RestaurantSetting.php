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
        'working_hours',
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
    ];

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }
}
