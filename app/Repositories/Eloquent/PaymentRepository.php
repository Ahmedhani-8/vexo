<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;
use App\Repositories\Contracts\PaymentRepositoryInterface;

final class PaymentRepository implements PaymentRepositoryInterface
{
    public function findForRestaurant(Restaurant $restaurant, int $id): ?Payment
    {
        return Payment::query()
            ->with(['order'])
            ->where('restaurant_id', $restaurant->id)
            ->find($id);
    }

    public function findForOrder(Order $order, ?string $provider = null): ?Payment
    {
        $query = Payment::query()->where('order_id', $order->id);

        if ($provider !== null) {
            $query->where('provider', $provider);
        }

        return $query->latest('id')->first();
    }

    public function create(array $data): Payment
    {
        return Payment::query()->create($data);
    }

    public function update(Payment $payment, array $data): Payment
    {
        $payment->fill($data)->save();

        return $payment->refresh();
    }
}