<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_PREPARING = 'preparing';

    public const STATUS_READY = 'ready';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_REJECTED = 'rejected';

    public const PAYMENT_STATUS_PENDING = 'pending';

    public const PAYMENT_STATUS_PAID = 'paid';

    public const PAYMENT_STATUS_FAILED = 'failed';

    public const PAYMENT_STATUS_REFUNDED = 'refunded';

    public const PAYMENT_STATUS_CANCELLED = 'cancelled';

    public const TYPE_DINE_IN = 'dine_in';

    public const TYPE_TAKEAWAY = 'takeaway';

    public const TYPE_DELIVERY = 'delivery';

    /** @var array<int, string> */
    public const ORDER_TYPES = [
        self::TYPE_DINE_IN,
        self::TYPE_TAKEAWAY,
        self::TYPE_DELIVERY,
    ];

    public const DELIVERY_STATUS_PENDING = 'pending';

    public const DELIVERY_STATUS_ASSIGNED = 'assigned';

    public const DELIVERY_STATUS_PICKED_UP = 'picked_up';

    public const DELIVERY_STATUS_OUT_FOR_DELIVERY = 'out_for_delivery';

    public const DELIVERY_STATUS_DELIVERED = 'delivered';

    public const DELIVERY_STATUS_FAILED = 'failed';

    public const DELIVERY_STATUS_CANCELLED = 'cancelled';

    /** @var array<int, string> */
    public const DELIVERY_STATUSES = [
        self::DELIVERY_STATUS_PENDING,
        self::DELIVERY_STATUS_ASSIGNED,
        self::DELIVERY_STATUS_PICKED_UP,
        self::DELIVERY_STATUS_OUT_FOR_DELIVERY,
        self::DELIVERY_STATUS_DELIVERED,
        self::DELIVERY_STATUS_FAILED,
        self::DELIVERY_STATUS_CANCELLED,
    ];

    protected $fillable = [
        'restaurant_id',
        'table_id',
        'customer_name',
        'customer_phone',
        'order_number',
        'customer_access_token_hash',
        'subtotal',
        'discount_total',
        'tax_total',
        'service_charge_total',
        'total',
        'payment_status',
        'order_status',
        'source',
        'order_type',
        'is_late_night',
        'is_home_project',
        'notes',
        'placed_at',
        'completed_at',
        'pickup_at',
        'delivery_zone_id',
        'delivery_address',
        'delivery_landmark',
        'delivery_notes',
        'delivery_fee',
        'delivery_user_id',
        'delivery_status',
        'assigned_at',
        'picked_up_at',
        'out_for_delivery_at',
        'delivered_at',
        'payment_method',
        'archived_at',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'discount_total' => 'decimal:2',
        'tax_total' => 'decimal:2',
        'service_charge_total' => 'decimal:2',
        'total' => 'decimal:2',
        'delivery_fee' => 'decimal:2',
        'is_late_night' => 'boolean',
        'is_home_project' => 'boolean',
        'placed_at' => 'datetime',
        'completed_at' => 'datetime',
        'pickup_at' => 'datetime',
        'assigned_at' => 'datetime',
        'picked_up_at' => 'datetime',
        'out_for_delivery_at' => 'datetime',
        'delivered_at' => 'datetime',
        'archived_at' => 'datetime',
    ];

    public function isPaid(): bool
    {
        return $this->payment_status === self::PAYMENT_STATUS_PAID;
    }

    public function isDineIn(): bool
    {
        return $this->order_type === self::TYPE_DINE_IN;
    }

    public function isTakeaway(): bool
    {
        return $this->order_type === self::TYPE_TAKEAWAY;
    }

    public function isDelivery(): bool
    {
        return $this->order_type === self::TYPE_DELIVERY;
    }

    public function getRouteKeyName(): string
    {
        return 'order_number';
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(DiningTable::class, 'table_id');
    }

    public function deliveryZone(): BelongsTo
    {
        return $this->belongsTo(DeliveryZone::class, 'delivery_zone_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function deliveryRejections(): HasMany
    {
        return $this->hasMany(OrderDeliveryRejection::class);
    }
}
