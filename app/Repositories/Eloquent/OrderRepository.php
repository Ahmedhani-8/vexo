<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Order;
use App\Models\Restaurant;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class OrderRepository implements OrderRepositoryInterface
{
    public function paginateQueue(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        $query = Order::query()
            ->with(['table', 'items.product', 'payments'])
            ->where('restaurant_id', $restaurant->id)
            ->where('payment_status', Order::PAYMENT_STATUS_PAID)
            ->whereIn('order_status', [
                Order::STATUS_PENDING,
                Order::STATUS_CONFIRMED,
                Order::STATUS_PREPARING,
                Order::STATUS_READY,
            ])
            ->orderByDesc('id');

        if (! empty($filters['search'])) {
            $search = '%' . $filters['search'] . '%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('order_number', 'like', $search)
                    ->orWhere('customer_phone', 'like', $search)
                    ->orWhere('customer_name', 'like', $search);
            });
        }

        if (! empty($filters['status'])) {
            $query->where('order_status', $filters['status']);
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Order
    {
        return Order::query()
            ->with(['table', 'items.product', 'payments'])
            ->where('restaurant_id', $restaurant->id)
            ->find($id);
    }

    public function findById(int $id): ?Order
    {
        return Order::query()->find($id);
    }

    public function findByOrderNumber(string $orderNumber): ?Order
    {
        return Order::query()->where('order_number', $orderNumber)->first();
    }

    public function existsByOrderNumber(string $orderNumber): bool
    {
        return Order::query()->where('order_number', $orderNumber)->exists();
    }

    public function create(array $data): Order
    {
        return Order::query()->create($data);
    }

    public function update(Order $order, array $data): Order
    {
        $order->fill($data)->save();

        return $order->refresh();
    }

    public function loadRelations(Order $order): Order
    {
        return $order->load(['restaurant', 'table', 'items.product', 'payments']);
    }
}
