<?php

declare(strict_types=1);

namespace App\Services\Identification;

use Illuminate\Support\Str;

final class TokenGenerator
{
    public function qrToken(int $length = 12): string
    {
        return Str::random($length);
    }
}