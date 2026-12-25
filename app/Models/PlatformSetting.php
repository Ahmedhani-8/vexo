<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'type',
        'group',
    ];

    public static function get(string $key, mixed $default = null): self
    {
        return static::firstOrCreate(
            ['key' => $key],
            ['value' => $default, 'type' => 'text', 'group' => 'general']
        );
    }
}
