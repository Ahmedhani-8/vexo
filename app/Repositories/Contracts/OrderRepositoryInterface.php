<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\Order;
use App\Models\Restaurant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface OrderRepositoryInterface
{
    public function paginateQueue(Restaurant $restaurant, array $filters = []): LengthAwarePaginator;

    public function statusCounts(Restaurant $restaurant): array;

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Order;

    public function findById(int $id): ?Order;

    public function findByOrderNumber(string $orderNumber): ?Order;

    public function existsByOrderNumber(string $orderNumber): bool;

    public function create(array $data): Order;

    public function update(Order $order, array $data): Order;

    public function loadRelations(Order $order): Order;
}
