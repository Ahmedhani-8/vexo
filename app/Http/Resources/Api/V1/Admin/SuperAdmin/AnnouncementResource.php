<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Admin\SuperAdmin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class AnnouncementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'body' => $this->body,
            'type' => $this->type,
            'audience_type' => $this->audience_type,
            'is_active' => (bool) $this->is_active,
            'is_pinned' => (bool) $this->is_pinned,
            'published_at' => $this->published_at?->toISOString(),
            'expires_at' => $this->expires_at?->toISOString(),
            'closed_at' => $this->closed_at?->toISOString(),
            'created_by' => $this->created_by,
            'creator' => UserResource::make($this->whenLoaded('creator')),
            'targeted_restaurants' => RestaurantSummaryResource::collection($this->whenLoaded('targetedRestaurants')),
            'targeted_plans' => PlanResource::collection($this->whenLoaded('targetedPlans')),
            'reads_count' => $this->whenCounted('reads'),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
