<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Admin\SuperAdmin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price_monthly' => $this->price_monthly,
            'price_yearly' => $this->price_yearly,
            'max_tables' => $this->max_tables,
            'max_products' => $this->max_products,
            'max_employees' => $this->max_employees,
            'max_storage_mb' => $this->max_storage_mb,
            'features' => $this->features,
            'is_active' => (bool) $this->is_active,
            'sort_order' => $this->sort_order,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
