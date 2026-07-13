<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;

interface PaymentRepositoryInterface
{
    public function findForRestaurant(Restaurant $restaurant, int $id): ?Payment;

    public function findForOrder(Order $order, ?string $provider = null): ?Payment;

    public function create(array $data): Payment;

    public function update(Payment $payment, array $data): Payment;
}