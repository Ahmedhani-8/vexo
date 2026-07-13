<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\Product;
use App\Models\Restaurant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface ProductRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator;

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Product;

    public function create(Restaurant $restaurant, array $data): Product;

    public function update(Product $product, array $data): Product;

    public function delete(Product $product): void;

    public function listForMenu(Restaurant $restaurant, ?int $categoryId = null): Collection;
}
