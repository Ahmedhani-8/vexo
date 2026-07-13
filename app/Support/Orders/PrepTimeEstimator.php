<?php

declare(strict_types=1);

namespace App\Support\Orders;

use Illuminate\Support\Collection;

final class PrepTimeEstimator
{
    public static function fromItems(?Collection $items): ?int
    {
        if (! $items || $items->isEmpty()) {
            return null;
        }

        $totalQuantity = $items->sum('quantity');

        if ($totalQuantity <= 3) {
            return 10;
        }

        if ($totalQuantity <= 6) {
            return 20;
        }

        return 30;
    }
}
