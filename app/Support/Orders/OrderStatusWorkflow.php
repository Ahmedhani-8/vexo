<?php

declare(strict_types=1);

namespace App\Support\Orders;

use App\Models\Order;
use InvalidArgumentException;

final class OrderStatusWorkflow
{
    /**
     * @var array<string, array<int, string>>
     */
    private array $transitions = [
        Order::STATUS_PENDING => [Order::STATUS_CONFIRMED, Order::STATUS_CANCELLED],
        Order::STATUS_CONFIRMED => [Order::STATUS_PREPARING, Order::STATUS_CANCELLED],
        Order::STATUS_PREPARING => [Order::STATUS_READY, Order::STATUS_CANCELLED],
        Order::STATUS_READY => [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED],
        Order::STATUS_COMPLETED => [],
        Order::STATUS_CANCELLED => [],
    ];

    public function assertCanTransition(string $currentStatus, string $newStatus): void
    {
        if (! in_array($newStatus, $this->transitions[$currentStatus] ?? [], true)) {
            throw new InvalidArgumentException('Invalid order status transition.');
        }
    }
}