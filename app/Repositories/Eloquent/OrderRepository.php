<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Order;
use App\Models\Restaurant;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

final class OrderRepository implements OrderRepositoryInterface
{
    public function paginateQueue(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        $allStatuses = [
            Order::STATUS_PENDING,
            Order::STATUS_CONFIRMED,
            Order::STATUS_PREPARING,
            Order::STATUS_READY,
            Order::STATUS_COMPLETED,
            Order::STATUS_CANCELLED,
        ];

        $query = Order::query()
            ->with(['table', 'items.product', 'payments', 'deliveryZone'])
            ->where('restaurant_id', $restaurant->id)
            ->where('is_late_night', false)
            ->whereNull('archived_at')
            ->whereNotExists(function ($subquery): void {
                $subquery->selectRaw('1')
                    ->from('restaurant_daily_rollovers')
                    ->whereColumn('restaurant_daily_rollovers.restaurant_id', 'orders.restaurant_id')
                    ->whereColumn('restaurant_daily_rollovers.business_date', DB::raw('DATE(orders.placed_at)'))
                    ->whereColumn('orders.placed_at', '<=', 'restaurant_daily_rollovers.rolled_over_at');
            })
            ->whereIn('order_status', $allStatuses)
            ->orderByDesc('id');

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('order_number', 'like', $search)
                    ->orWhere('customer_phone', 'like', $search)
                    ->orWhere('customer_name', 'like', $search);
            });
        }

        if (! empty($filters['status'])) {
            $query->where('order_status', $filters['status']);
        }

        if (! empty($filters['order_type'])) {
            $query->where('order_type', $filters['order_type']);
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function statusCounts(Restaurant $restaurant): array
    {
        $query = Order::query()
            ->where('restaurant_id', $restaurant->id);
        $query->where('is_late_night', false);
        $query->whereNull('archived_at');
        $query->whereNotExists(function ($subquery): void {
            $subquery->selectRaw('1')
                ->from('restaurant_daily_rollovers')
                ->whereColumn('restaurant_daily_rollovers.restaurant_id', 'orders.restaurant_id')
                ->whereColumn('restaurant_daily_rollovers.business_date', DB::raw('DATE(orders.placed_at)'))
                ->whereColumn('orders.placed_at', '<=', 'restaurant_daily_rollovers.rolled_over_at');
        });

        $allStatuses = [
            Order::STATUS_PENDING,
            Order::STATUS_CONFIRMED,
            Order::STATUS_PREPARING,
            Order::STATUS_READY,
            Order::STATUS_COMPLETED,
            Order::STATUS_CANCELLED,
        ];

        $counts = ['total' => (clone $query)->whereIn('order_status', $allStatuses)->count()];
        foreach ($allStatuses as $status) {
            $counts[$status] = (clone $query)->where('order_status', $status)->count();
        }

        return $counts;
    }

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Order
    {
        return Order::query()
            ->with(['table', 'items.product', 'payments', 'deliveryZone'])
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
        return $order->load(['restaurant', 'table', 'items.product', 'payments', 'deliveryZone']);
    }
}
