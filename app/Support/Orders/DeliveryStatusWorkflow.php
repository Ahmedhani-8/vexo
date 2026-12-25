<?php

declare(strict_types=1);

namespace App\Support\Orders;

use App\Models\Order;
use InvalidArgumentException;

final class DeliveryStatusWorkflow
{
    /**
     * @var array<string, array<int, string>>
     */
    private array $transitions = [
        Order::DELIVERY_STATUS_PENDING => [Order::DELIVERY_STATUS_ASSIGNED, Order::DELIVERY_STATUS_CANCELLED],
        Order::DELIVERY_STATUS_ASSIGNED => [Order::DELIVERY_STATUS_PICKED_UP, Order::DELIVERY_STATUS_CANCELLED],
        Order::DELIVERY_STATUS_PICKED_UP => [Order::DELIVERY_STATUS_OUT_FOR_DELIVERY, Order::DELIVERY_STATUS_CANCELLED],
        Order::DELIVERY_STATUS_OUT_FOR_DELIVERY => [Order::DELIVERY_STATUS_DELIVERED, Order::DELIVERY_STATUS_FAILED],
        Order::DELIVERY_STATUS_DELIVERED => [],
        Order::DELIVERY_STATUS_FAILED => [],
        Order::DELIVERY_STATUS_CANCELLED => [],
    ];

    public function assertCanTransition(string $currentStatus, string $newStatus): void
    {
        if (! in_array($newStatus, $this->transitions[$currentStatus] ?? [], true)) {
            throw new InvalidArgumentException('Invalid delivery status transition.');
        }
    }
}
