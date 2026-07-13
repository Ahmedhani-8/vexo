<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProductImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'product_id' => $this->product_id,
            'path' => $this->path,
            'alt_text' => $this->alt_text,
            'sort_order' => $this->sort_order,
            'is_primary' => (bool) $this->is_primary,
            'url' => $this->path ? asset('storage/' . $this->path) : null,
        ];
    }
}
