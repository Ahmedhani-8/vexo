<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\Category;
use App\Models\Restaurant;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class CategoryService
{
    public function __construct(private readonly CategoryRepositoryInterface $categories)
    {
    }

    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        return $this->categories->paginate($restaurant, $filters);
    }

    public function create(Restaurant $restaurant, array $data): Category
    {
        return $this->categories->create($restaurant, $data);
    }

    public function update(Category $category, array $data): Category
    {
        return $this->categories->update($category, $data);
    }

    public function delete(Category $category): void
    {
        $this->categories->delete($category);
    }

    public function reorder(Restaurant $restaurant, array $items): void
    {
        foreach ($items as $item) {
            $category = $restaurant->categories()->find($item['id']);
            if ($category) {
                $category->update(['sort_order' => $item['sort_order']]);
            }
        }
    }
}
