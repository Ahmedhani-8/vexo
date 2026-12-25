<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\Product;
use App\Models\Restaurant;
use App\Repositories\Contracts\ProductRepositoryInterface;
use App\Support\Storage\MediaStorage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;

final class ProductService
{
    public function __construct(
        private readonly ProductRepositoryInterface $products,
        private readonly MediaStorage $mediaStorage,
    ) {}

    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        return $this->products->paginate($restaurant, $filters);
    }

    public function create(Restaurant $restaurant, array $data): Product
    {
        $product = $this->products->create($restaurant, Arr::only($data, [
            'category_id', 'name', 'slug', 'description', 'price', 'discount_price',
            'cost_price', 'sku', 'is_available', 'is_featured', 'prep_time_minutes',
            'position', 'calories', 'tags',
        ]));

        if (! empty($data['images'])) {
            $this->uploadImages($product, $data['images']);
        }

        return $product->refresh();
    }

    public function update(Product $product, array $data): Product
    {
        $product = $this->products->update($product, Arr::only($data, [
            'category_id', 'name', 'slug', 'description', 'price', 'discount_price',
            'cost_price', 'sku', 'is_available', 'is_featured', 'prep_time_minutes',
            'position', 'calories', 'tags',
        ]));

        if (! empty($data['images'])) {
            foreach ($product->images as $oldImage) {
                $this->mediaStorage->delete($oldImage->path);
                $oldImage->delete();
            }
            $this->uploadImages($product, $data['images']);
        }

        return $product->refresh();
    }

    public function duplicate(Product $product): Product
    {
        $data = $product->toArray();
        $data['name'] = $data['name'].' (Copy)';
        $data['slug'] = $data['slug'].'-copy-'.strtolower(uniqid());
        $data['is_available'] = false;
        $data['is_featured'] = false;

        unset($data['id'], $data['created_at'], $data['updated_at'], $data['deleted_at']);

        $newProduct = $this->products->create(
            $product->restaurant,
            $data,
        );

        foreach ($product->images as $image) {
            $newProduct->images()->create([
                'restaurant_id' => $newProduct->restaurant_id,
                'path' => $image->path,
                'alt_text' => $image->alt_text,
                'sort_order' => $image->sort_order,
                'is_primary' => $image->is_primary,
            ]);
        }

        return $newProduct->load(['category', 'images']);
    }

    public function reorder(Restaurant $restaurant, array $items): void
    {
        foreach ($items as $item) {
            $product = $restaurant->products()->find($item['id']);
            if ($product) {
                $product->update(['position' => $item['sort_order']]);
            }
        }
    }

    public function delete(Product $product): void
    {
        foreach ($product->images as $image) {
            $this->mediaStorage->delete($image->path);
            $image->delete();
        }

        $this->products->delete($product);
    }

    public function uploadImages(Product $product, array $images): Product
    {
        $product->loadMissing('restaurant');

        foreach ($images as $index => $image) {
            $path = $this->mediaStorage->storeProductImage($image, $product->restaurant->slug, $product->slug);

            $product->images()->create([
                'restaurant_id' => $product->restaurant_id,
                'path' => $path,
                'alt_text' => $product->name,
                'sort_order' => $index,
                'is_primary' => $index === 0,
            ]);
        }

        return $product->load('images');
    }

    public function removeImage(Product $product, int $imageId): void
    {
        $image = $product->images()->findOrFail($imageId);
        $this->mediaStorage->delete($image->path);
        $image->delete();
    }
}
