<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Category;
use App\Models\Restaurant;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

final class CategoryRepository implements CategoryRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        $query = Category::query()
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('sort_order')
            ->orderBy('name');

        if (! empty($filters['search'])) {
            $search = '%' . $filters['search'] . '%';
            $query->where('name', 'like', $search);
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Category
    {
        return Category::query()
            ->where('restaurant_id', $restaurant->id)
            ->find($id);
    }

    public function create(Restaurant $restaurant, array $data): Category
    {
        $data['restaurant_id'] = $restaurant->id;

        return Category::query()->create($data);
    }

    public function update(Category $category, array $data): Category
    {
        $category->fill($data)->save();

        return $category->refresh();
    }

    public function delete(Category $category): void
    {
        $category->delete();
    }

    public function listForMenu(Restaurant $restaurant): Collection
    {
        return Category::query()
            ->where('restaurant_id', $restaurant->id)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
    }
}
