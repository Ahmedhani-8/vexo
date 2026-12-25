<?php

declare(strict_types=1);

namespace App\Services\Customer;

use App\Models\Product;
use App\Models\Restaurant;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use App\Repositories\Contracts\ProductRepositoryInterface;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

final class PublicMenuService
{
    public function __construct(
        private readonly CategoryRepositoryInterface $categories,
        private readonly ProductRepositoryInterface $products,
        private readonly RestaurantContextResolver $resolver,
    ) {}

    public function resolveContext(string $token): array
    {
        $table = $this->resolver->resolveByToken($token);

        if ($table === null) {
            abort(404, 'Invalid QR token.');
        }

        if (! $table->restaurant->is_active) {
            abort(404, 'This restaurant is currently unavailable.');
        }

        if (! $table->is_active) {
            abort(404, 'This table is no longer active.');
        }

        if ($table->status === 'disabled') {
            abort(404, 'This table is currently unavailable.');
        }

        return [
            'restaurant' => $table->restaurant->load('settings'),
            'table' => $table,
        ];
    }

    public function menu(Restaurant $restaurant): array
    {
        $categories = $this->categories->listForMenu($restaurant);
        $products = $this->products->listForMenu($restaurant);

        return [
            'restaurant' => $restaurant->load('settings'),
            'categories' => $categories,
            'products' => $products,
        ];
    }

    public function categories(Restaurant $restaurant): Collection
    {
        return $this->categories->listForMenu($restaurant);
    }

    public function products(Restaurant $restaurant, array $filters = []): Collection
    {
        $products = $this->products->listForMenu(
            $restaurant,
            isset($filters['category_id']) ? (int) $filters['category_id'] : null,
        );

        if (! empty($filters['search'])) {
            $search = Str::lower((string) $filters['search']);

            $products = $products->filter(function (Product $product) use ($search): bool {
                return Str::contains(Str::lower($product->name.' '.($product->description ?? '').' '.($product->sku ?? '')), $search);
            })->values();
        }

        return $products;
    }

    public function product(Restaurant $restaurant, Product $product): Product
    {
        abort_unless($product->restaurant_id === $restaurant->id && $product->is_available, 404, 'Product not found.');

        return $product->load(['category', 'images']);
    }
}
