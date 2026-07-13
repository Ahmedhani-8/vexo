<?php

declare(strict_types=1);

namespace App\Support\Orders;

use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Support\Str;

final class OrderNumberGenerator
{
    public function __construct(private readonly OrderRepositoryInterface $orders)
    {
    }

    public function generate(): string
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $candidate = sprintf(
                'ORD-%s-%s',
                now()->format('Ymd'),
                Str::upper(Str::random(6))
            );

            if (! $this->orders->existsByOrderNumber($candidate)) {
                return $candidate;
            }
        }

        throw new \RuntimeException('Unable to generate a unique order number.');
    }
}