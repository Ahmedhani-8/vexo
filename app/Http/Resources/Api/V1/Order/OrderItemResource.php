<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Order;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class OrderItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lateNightDeal = $this->relationLoaded('lateNightDeal') ? $this->lateNightDeal : null;
        $product = $lateNightDeal?->relationLoaded('product') ? $lateNightDeal->product : null;
        $directProduct = $this->relationLoaded('product') ? $this->product : null;
        $targetProduct = $product ?? $directProduct;
        $image = $targetProduct?->relationLoaded('images')
            ? ($targetProduct->images->firstWhere('is_primary', true) ?? $targetProduct->images->first())
            : null;

        $imageUrl = null;
        if ($image) {
            $path = $image->image_path ?? $image->path ?? null;
            $imageUrl = $path ? asset('storage/' . $path) : null;
        }

        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'late_night_deal_id' => $this->late_night_deal_id,
            'is_late_night_deal' => $this->late_night_deal_id !== null,
            'original_price_snapshot' => $this->original_price_snapshot,
            'discount_percentage_snapshot' => $this->discount_percentage_snapshot,
            'restaurant_offer_id' => $this->restaurant_offer_id,
            'product_name_snapshot' => $this->product_name_snapshot,
            'offer_name_snapshot' => $this->offer_name_snapshot,
            'offer_items_snapshot' => $this->offer_items_snapshot,
            'unit_price_snapshot' => $this->unit_price_snapshot,
            'quantity' => $this->quantity,
            'line_total' => $this->line_total,
            'notes' => $this->notes,
            'image_url' => $imageUrl,
            'restaurant' => $this->when($this->relationLoaded('restaurant') && $this->restaurant, [
                'id' => $this->restaurant?->id,
                'name' => $this->restaurant?->name,
            ]),
        ];
    }
}
