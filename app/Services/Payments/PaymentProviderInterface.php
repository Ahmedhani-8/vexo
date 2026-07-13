<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Models\Order;

interface PaymentProviderInterface
{
    public function name(): string;

    public function initialize(Order $order, array $payload = []): array;

    public function confirm(string $reference, array $payload = []): array;
}