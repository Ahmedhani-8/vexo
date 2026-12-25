<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

final class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $this->price,
            'discount_price' => $this->discount_price,
            'cost_price' => $this->cost_price,
            'sku' => $this->sku,
            'is_available' => (bool) $this->is_available,
            'is_featured' => (bool) $this->is_featured,
            'stock_quantity' => $this->stock_quantity,
            'prep_time_minutes' => $this->prep_time_minutes,
            'position' => $this->position,
            'calories' => $this->calories,
            'tags' => $this->tags,
            'category' => CategoryResource::make($this->whenLoaded('category')),
            'restaurant' => $this->whenLoaded('restaurant', fn () => [
                'name' => $this->restaurant->name,
                'slug' => $this->restaurant->slug,
            ]),
            'images' => ProductImageResource::collection($this->whenLoaded('images')),
            'image_url' => $this->whenLoaded('images', function () {
                $image = $this->images->firstWhere('is_primary', true) ?? $this->images->first();

                return $image?->path ? asset('storage/'.$image->path) : null;
            }),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
