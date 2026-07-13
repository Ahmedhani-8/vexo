<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PublicProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $this->price,
            'discount_price' => $this->discount_price,
            'is_featured' => (bool) $this->is_featured,
            'prep_time_minutes' => $this->prep_time_minutes,
            'calories' => $this->calories,
            'tags' => $this->tags,
            'images' => $this->whenLoaded('images', function (): array {
                return $this->images->map(fn ($image) => [
                    'id' => $image->id,
                    'path' => $image->path,
                    'url' => asset('storage/' . $image->path),
                    'is_primary' => (bool) $image->is_primary,
                ])->all();
            }, []),
        ];
    }
}
