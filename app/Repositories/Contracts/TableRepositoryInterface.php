<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\DiningTable;
use App\Models\Restaurant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface TableRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator;

    public function findForRestaurant(Restaurant $restaurant, int $id): ?DiningTable;

    public function create(Restaurant $restaurant, array $data): DiningTable;

    public function update(DiningTable $table, array $data): DiningTable;

    public function delete(DiningTable $table): void;

    public function allForRestaurant(Restaurant $restaurant): Collection;
}
