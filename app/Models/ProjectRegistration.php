<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class ProjectRegistration extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_NEW = 'new';
    public const STATUS_UNDER_REVIEW = 'under_review';
    public const STATUS_CONTACTED = 'contacted';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_REJECTED = 'rejected';

    public const STATUSES = [
        self::STATUS_NEW,
        self::STATUS_UNDER_REVIEW,
        self::STATUS_CONTACTED,
        self::STATUS_APPROVED,
        self::STATUS_REJECTED,
    ];

    protected $fillable = [
        'reference_code',
        'full_name',
        'phone_country_code',
        'phone',
        'whatsapp_country_code',
        'whatsapp',
        'business_name',
        'business_type',
        'city',
        'area',
        'email',
        'notes',
        'status',
        'admin_notes',
        'restaurant_id',
        'reviewed_at',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    protected $appends = [
        'full_phone',
        'full_whatsapp',
        'whatsapp_url',
    ];

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function getFullPhoneAttribute(): string
    {
        $code = trim($this->phone_country_code ?? '');
        $phone = trim($this->phone ?? '');
        return trim("{$code} {$phone}");
    }

    public function getFullWhatsappAttribute(): string
    {
        $code = trim($this->whatsapp_country_code ?? '');
        $whatsapp = trim($this->whatsapp ?? '');
        return trim("{$code} {$whatsapp}");
    }

    public function getWhatsappUrlAttribute(): string
    {
        $raw = ($this->whatsapp_country_code ?? '') . ($this->whatsapp ?? '');
        $digits = preg_replace('/\D+/', '', $raw);
        return $digits ? "https://wa.me/{$digits}" : '';
    }

    public static function generateUniqueReference(): string
    {
        do {
            $code = 'PR-' . strtoupper(Str::random(6));
        } while (static::where('reference_code', $code)->exists());

        return $code;
    }
}

