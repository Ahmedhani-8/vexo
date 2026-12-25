<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasApiTokens;
    use HasFactory;
    use HasRoles;
    use Notifiable;
    use SoftDeletes;

    protected $fillable = [
        'name',
        'avatar_path',
        'email',
        'phone',
        'password',
        'status',
        'delivery_takeaway_enabled',
        'delivery_delivery_enabled',
        'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
        'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
    ];

    protected $appends = [
        'avatar_url',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'delivery_takeaway_enabled' => 'boolean',
        'delivery_delivery_enabled' => 'boolean',
        'payment_bank_palestine_enabled' => 'boolean',
        'payment_palpay_enabled' => 'boolean',
        'payment_jawwal_pay_enabled' => 'boolean',
    ];

    public function ownedRestaurants(): HasMany
    {
        return $this->hasMany(Restaurant::class, 'owner_user_id');
    }

    public function employeeAssignments(): HasMany
    {
        return $this->hasMany(Employee::class);
    }

    public function announcementReads(): HasMany
    {
        return $this->hasMany(AnnouncementRead::class);
    }

    public function supportTicketReplies(): HasMany
    {
        return $this->hasMany(SupportTicketReply::class);
    }

    public function deliveryZones(): HasMany
    {
        return $this->hasMany(DeliveryZone::class, 'delivery_user_id');
    }

    public function isSuperAdmin(): bool
    {
        return $this->hasRole('super-admin');
    }

    public function isHomeProjectOwner(): bool
    {
        return $this->hasRole('home-project-owner');
    }

    public function getAvatarUrlAttribute(): ?string
    {
        if ($this->avatar_path === null) {
            return null;
        }

        return asset('storage/'.$this->avatar_path);
    }

    public function canManageRestaurantById(int $restaurantId): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        if ($this->ownedRestaurants()->whereKey($restaurantId)->exists()) {
            return true;
        }

        return $this->employeeAssignments()->where('restaurant_id', $restaurantId)->exists();
    }
}
