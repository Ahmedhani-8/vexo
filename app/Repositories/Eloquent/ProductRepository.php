<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Product;
use App\Models\Restaurant;
use App\Repositories\Contracts\ProductRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

final class ProductRepository implements ProductRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        $query = Product::query()
            ->with(['category', 'images'])
            ->where('restaurant_id', $restaurant->id);

        if (! empty($filters['search'])) {
            $search = '%' . $filters['search'] . '%';
            $query->where(function (Builder $builder) use ($search): void {
                $builder->where('name', 'like', $search)
                    ->orWhere('slug', 'like', $search)
                    ->orWhere('sku', 'like', $search)
                    ->orWhere('tags', 'like', $search);
            });
        }

        if (! empty($filters['category_id'])) {
            $query->where('category_id', (int) $filters['category_id']);
        }

        if (isset($filters['is_available']) && $filters['is_available'] !== '') {
            $query->where('is_available', (bool) $filters['is_available']);
        }

        if (isset($filters['is_featured']) && $filters['is_featured'] !== '') {
            $query->where('is_featured', (bool) $filters['is_featured']);
        }

        $query->orderBy(self::resolveSortColumn($filters), self::resolveSortDirection($filters));

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function findForRestaurant(Restaurant $restaurant, int $id): ?Product
    {
        return Product::query()
            ->with(['category', 'images'])
            ->where('restaurant_id', $restaurant->id)
            ->find($id);
    }

    public function create(Restaurant $restaurant, array $data): Product
    {
        $data['restaurant_id'] = $restaurant->id;

        return Product::query()->create($data);
    }

    public function update(Product $product, array $data): Product
    {
        $product->fill($data)->save();

        return $product->refresh();
    }

    public function delete(Product $product): void
    {
        $product->delete();
    }

    public function listForMenu(Restaurant $restaurant, ?int $categoryId = null): Collection
    {
        $query = Product::query()
            ->with(['images'])
            ->where('restaurant_id', $restaurant->id)
            ->where('is_available', true)
            ->orderBy('position')
            ->orderBy('name');

        if ($categoryId !== null) {
            $query->where('category_id', $categoryId);
        }

        return $query->get();
    }

    private static function resolveSortColumn(array $filters): string
    {
        return match ($filters['sort'] ?? null) {
            'newest' => 'created_at',
            'oldest' => 'created_at',
            'price_asc' => 'price',
            'price_desc' => 'price',
            'name_desc' => 'name',
            default => 'position',
        };
    }

    private static function resolveSortDirection(array $filters): string
    {
        return match ($filters['sort'] ?? null) {
            'oldest', 'price_asc', 'name_asc' => 'asc',
            default => 'desc',
        };
    }
}
