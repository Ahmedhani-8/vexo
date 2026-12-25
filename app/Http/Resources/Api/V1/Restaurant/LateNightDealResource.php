<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class LateNightDealResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $product = $this->product;
        $image = $product?->images?->firstWhere('is_primary', true) ?? $product?->images?->first();
        $status = $this->remaining_quantity < 1 ? 'sold_out' : (! $this->is_active ? 'paused' : ($this->expires_at?->isPast() ? 'expired' : ($this->isEligible(now()) ? 'active' : 'scheduled')));
        return [
            'id' => $this->id, 'product_id' => $this->product_id,
            'product_name' => $product?->name, 'product_description' => $product?->description,
            'image_url' => $image ? asset('storage/'.$image->path) : null,
            'original_price' => $product?->price, 'discount_percentage' => $this->discount_percentage,
            'discounted_price' => $product ? $this->discountedPrice() : null,
            'available_quantity' => $this->available_quantity, 'remaining_quantity' => $this->remaining_quantity,
            'is_active' => (bool) $this->is_active, 'expires_at' => $this->expires_at?->toIso8601String(), 'status' => $status,
        ];
    }
}
