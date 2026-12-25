<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupportTicket extends Model
{
    use HasFactory;

    public const STATUS_OPEN = 'open';

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_WAITING_FOR_OWNER = 'waiting_for_owner';

    public const STATUS_RESOLVED = 'resolved';

    public const STATUS_CLOSED = 'closed';

    public const PRIORITY_LOW = 'low';

    public const PRIORITY_NORMAL = 'normal';

    public const PRIORITY_HIGH = 'high';

    public const PRIORITY_URGENT = 'urgent';

    public const CATEGORIES = [
        'technical' => 'Technical Issue',
        'billing' => 'Billing',
        'account' => 'Account',
        'orders' => 'Orders',
        'menu' => 'Menu',
        'other' => 'Other',
    ];

    protected $fillable = [
        'restaurant_id',
        'user_id',
        'ticket_number',
        'subject',
        'description',
        'category',
        'status',
        'priority',
        'assigned_to',
        'last_reply_at',
        'resolved_at',
        'closed_at',
    ];

    protected $casts = [
        'resolved_at' => 'datetime',
        'closed_at' => 'datetime',
        'last_reply_at' => 'datetime',
    ];

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(SupportTicketReply::class);
    }

    public function lastReply(): HasMany
    {
        return $this->replies()->latest();
    }

    public function scopeWithLastReply($query)
    {
        return $query->with(['lastReply' => function ($q) {
            $q->limit(1);
        }]);
    }

    public static function generateTicketNumber(): string
    {
        $date = now()->format('Ymd');
        $prefix = "SUP-{$date}-";

        $last = static::where('ticket_number', 'like', "{$prefix}%")
            ->orderByDesc('ticket_number')
            ->value('ticket_number');

        if ($last) {
            $lastNumber = (int) substr($last, -4);
            $next = str_pad((string) ($lastNumber + 1), 4, '0', STR_PAD_LEFT);
        } else {
            $next = '0001';
        }

        return "{$prefix}{$next}";
    }
}
