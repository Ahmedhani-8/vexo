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
            'subtotal' => $this->subtotal,
            'discount_total' => $this->discount_total,
            'tax_total' => $this->tax_total,
            'service_charge_total' => $this->service_charge_total,
            'total' => $this->total,
            'payment_status' => $this->payment_status,
            'order_status' => $this->order_status,
            'source' => $this->source,
            'notes' => $this->notes,
            'placed_at' => $this->placed_at,
            'completed_at' => $this->completed_at,
            'estimated_preparation_time' => $this->when(
                $this->relationLoaded('items'),
                fn () => PrepTimeEstimator::fromItems($this->items)
            ),
            'table' => $this->whenLoaded('table'),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
        ];
    }
}