<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\Category;
use App\Models\Restaurant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface CategoryRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator;

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Category;

    public function create(Restaurant $restaurant, array $data): Category;

    public function update(Category $category, array $data): Category;

    public function delete(Category $category): void;

    public function listForMenu(Restaurant $restaurant): Collection;
}
