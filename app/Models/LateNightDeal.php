<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class LateNightDeal extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id', 'product_id', 'discount_percentage', 'available_quantity',
        'remaining_quantity', 'is_active', 'expires_at',
    ];

    protected $casts = [
        'discount_percentage' => 'integer',
        'available_quantity' => 'integer',
        'remaining_quantity' => 'integer',
        'is_active' => 'boolean',
        'expires_at' => 'datetime',
    ];

    public function restaurant(): BelongsTo { return $this->belongsTo(Restaurant::class); }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }

    public function discountedPrice(): string
    {
        return number_format(((float) $this->product->price) * (1 - $this->discount_percentage / 100), 2, '.', '');
    }

    public function isEligible(Carbon $now): bool
    {
        $settings = $this->restaurant->settings;
        if (! $settings?->late_night_enabled || ! $this->is_active || $this->remaining_quantity < 1 || ! $this->product?->is_available) {
            return false;
        }
        if ($this->expires_at && $this->expires_at->lte($now)) return false;
        return (bool) $settings->late_night_manual_active;
    }
}
