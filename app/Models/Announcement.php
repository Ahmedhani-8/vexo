<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Announcement extends Model
{
    use HasFactory;

    public const TYPE_INFO = 'info';

    public const TYPE_WARNING = 'warning';

    public const TYPE_MAINTENANCE = 'maintenance';

    public const AUDIENCE_ALL = 'all';

    public const AUDIENCE_RESTAURANTS = 'restaurants';

    public const AUDIENCE_PLANS = 'plans';

    protected $fillable = [
        'title',
        'body',
        'type',
        'audience_type',
        'is_active',
        'is_pinned',
        'published_at',
        'expires_at',
        'closed_at',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_pinned' => 'boolean',
        'published_at' => 'datetime',
        'expires_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function targetedRestaurants(): BelongsToMany
    {
        return $this->belongsToMany(Restaurant::class, 'announcement_restaurants');
    }

    public function targetedPlans(): BelongsToMany
    {
        return $this->belongsToMany(Plan::class, 'announcement_plans');
    }

    public function reads(): HasMany
    {
        return $this->hasMany(AnnouncementRead::class);
    }

    public function isPublished(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        return true;
    }

    public function isVisibleToRestaurant(Restaurant $restaurant): bool
    {
        if (! $this->isPublished()) {
            return false;
        }

        return match ($this->audience_type) {
            self::AUDIENCE_ALL => true,
            self::AUDIENCE_RESTAURANTS => $this->targetedRestaurants()->whereKey($restaurant->id)->exists(),
            self::AUDIENCE_PLANS => $this->targetedPlans()
                ->whereHas('subscriptions', fn ($q) => $q->where('restaurant_id', $restaurant->id)->where('status', 'active'))
                ->exists(),
            default => false,
        };
    }
}
