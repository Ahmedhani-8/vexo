<?php

declare(strict_types=1);

namespace App\Support\Qr;

use Illuminate\Support\Str;

final class QrTokenGenerator
{
    public function generate(): string
    {
        return Str::random(20);
    }
}
