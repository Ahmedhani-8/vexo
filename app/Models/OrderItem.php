<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'order_id',
        'product_id',
        'restaurant_offer_id',
        'late_night_deal_id',
        'product_name_snapshot',
        'offer_name_snapshot',
        'offer_items_snapshot',
        'unit_price_snapshot',
        'original_price_snapshot',
        'discount_percentage_snapshot',
        'quantity',
        'line_total',
        'notes',
    ];

    protected $casts = [
        'unit_price_snapshot' => 'decimal:2',
        'original_price_snapshot' => 'decimal:2',
        'discount_percentage_snapshot' => 'integer',
        'line_total' => 'decimal:2',
        'quantity' => 'integer',
        'offer_items_snapshot' => 'array',
    ];

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function lateNightDeal(): BelongsTo
    {
        return $this->belongsTo(LateNightDeal::class);
    }
}
