<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Order;

use App\Support\Orders\PrepTimeEstimator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'table_id' => $this->table_id,
            'customer_name' => $this->customer_name,
            'customer_phone' => $this->customer_phone,
            'order_number' => $this->order_number,
            'access_token' => $this->when(
                filled($this->getAttribute('customer_access_token')),
                $this->getAttribute('customer_access_token')
            ),
            'subtotal' => $this->subtotal,
            'discount_total' => $this->discount_total,
            'tax_total' => $this->tax_total,
            'service_charge_total' => $this->service_charge_total,
            'total' => $this->total,
            'payment_status' => $this->payment_status,
            'order_status' => $this->order_status,
            'source' => $this->source,
            'order_type' => $this->order_type,
            'is_late_night' => (bool) $this->is_late_night,
            'is_home_project' => (bool) $this->is_home_project,
            'notes' => $this->notes,
            'placed_at' => $this->placed_at,
            'completed_at' => $this->completed_at,
            'pickup_at' => $this->pickup_at,
            'delivery_zone_id' => $this->delivery_zone_id,
            'delivery_address' => $this->delivery_address,
            'delivery_landmark' => $this->delivery_landmark,
            'delivery_notes' => $this->delivery_notes,
            'delivery_fee' => $this->delivery_fee,
            'delivery_status' => $this->delivery_status,
            'payment_method' => $this->payment_method,
            'estimated_preparation_time' => $this->when(
                $this->relationLoaded('items'),
                fn () => PrepTimeEstimator::fromItems($this->items)
            ),
            'table' => $this->whenLoaded('table'),
            'restaurant' => $this->whenLoaded('restaurant', fn () => [
                'id' => $this->restaurant->id,
                'name' => $this->restaurant->name,
                'slug' => $this->restaurant->slug,
                'type' => $this->restaurant->type,
                'phone' => $this->restaurant->phone,
                'address' => $this->restaurant->address,
                'city' => $this->restaurant->city,
            ]),
            'restaurants' => $this->when(
                $this->relationLoaded('items'),
                fn () => $this->items
                    ->filter(fn ($item) => $item->restaurant)
                    ->unique('restaurant_id')
                    ->map(fn ($item) => [
                        'id' => $item->restaurant->id,
                        'name' => $item->restaurant->name,
                    ])->values()
            ),
            'delivery_zone' => $this->whenLoaded('deliveryZone'),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
        ];
    }
}
