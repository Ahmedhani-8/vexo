<?php

declare(strict_types=1);

namespace App\Support\Qr;

use SimpleSoftwareIO\QrCode\Facades\QrCode;
use Illuminate\Support\Facades\Storage;

final class QrCodeWriter
{
    public function storeSvg(string $token, string $restaurantSlug, string $tableNumber): string
    {
        $path = 'restaurants/' . $restaurantSlug . '/tables/' . $tableNumber . '/qr-' . $token . '.svg';
        $svg = QrCode::format('svg')
            ->size(320)
            ->margin(2)
            ->generate(url('/q/' . $token));

        Storage::disk('public')->put($path, $svg);

        return $path;
    }
}
