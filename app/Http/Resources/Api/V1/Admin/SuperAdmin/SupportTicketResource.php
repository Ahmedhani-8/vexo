<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Admin\SuperAdmin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class SupportTicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'user_id' => $this->user_id,
            'subject' => $this->subject,
            'description' => $this->description,
            'status' => $this->status,
            'priority' => $this->priority,
            'assigned_to' => $this->assigned_to,
            'resolved_at' => $this->resolved_at?->toISOString(),
            'closed_at' => $this->closed_at?->toISOString(),
            'restaurant' => RestaurantSummaryResource::make($this->whenLoaded('restaurant')),
            'user' => UserResource::make($this->whenLoaded('user')),
            'assigned_to_user' => UserResource::make($this->whenLoaded('assignedTo')),
            'replies' => SupportTicketReplyResource::collection($this->whenLoaded('replies')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
