<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Admin\SuperAdmin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class SubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'plan_id' => $this->plan_id,
            'status' => $this->status,
            'trial_ends_at' => $this->trial_ends_at?->toISOString(),
            'starts_at' => $this->starts_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'canceled_at' => $this->canceled_at?->toISOString(),
            'billing_period' => $this->billing_period,
            'amount' => $this->amount,
            'notes' => $this->notes,
            'plan' => PlanResource::make($this->whenLoaded('plan')),
            'restaurant' => RestaurantSummaryResource::make($this->whenLoaded('restaurant')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
