<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Category;
use App\Models\Restaurant;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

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
        $position = max(1, (int) ($data['sort_order'] ?? 1));

        return DB::transaction(function () use ($restaurant, $data, $position): Category {
            $restaurant->categories()
                ->where('sort_order', '>=', $position)
                ->increment('sort_order');

            return Category::query()->create(array_merge($data, ['sort_order' => $position]));
        });
    }

    public function update(Category $category, array $data): Category
    {
        if (array_key_exists('sort_order', $data)) {
            $position = max(1, (int) $data['sort_order']);
            DB::transaction(function () use ($category, $data, $position): void {
                $current = (int) $category->sort_order;
                if ($position < $current) {
                    $category->restaurant->categories()
                        ->where('id', '<>', $category->id)
                        ->whereBetween('sort_order', [$position, $current - 1])
                        ->increment('sort_order');
                } elseif ($position > $current) {
                    $category->restaurant->categories()
                        ->where('id', '<>', $category->id)
                        ->whereBetween('sort_order', [$current + 1, $position])
                        ->decrement('sort_order');
                }
                $category->fill(array_merge($data, ['sort_order' => $position]))->save();
            });
        } else {
            $category->fill($data)->save();
        }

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
