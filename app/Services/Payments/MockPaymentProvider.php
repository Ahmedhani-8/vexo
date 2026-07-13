<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Models\Order;

final class MockPaymentProvider implements PaymentProviderInterface
{
    public function name(): string
    {
        return 'mock';
    }

    public function initialize(Order $order, array $payload = []): array
    {
        return [
            'provider' => $this->name(),
            'reference' => 'mock_' . $order->order_number,
            'status' => 'pending',
            'checkout_url' => null,
        ];
    }

    public function confirm(string $reference, array $payload = []): array
    {
        return [
            'provider' => $this->name(),
            'reference' => $reference,
            'status' => 'paid',
        ];
    }
}