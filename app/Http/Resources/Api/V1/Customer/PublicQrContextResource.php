<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PublicQrContextResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'restaurant' => [
                'id' => $this['restaurant']->id,
                'name' => $this['restaurant']->name,
                'slug' => $this['restaurant']->slug,
                'logo_path' => $this['restaurant']->logo_path,
                'currency' => $this['restaurant']->currency,
                'default_locale' => $this['restaurant']->default_locale,
            ],
            'table' => [
                'id' => $this['table']->id,
                'restaurant_id' => $this['table']->restaurant_id,
                'name' => $this['table']->name,
                'table_number' => $this['table']->table_number,
                'capacity' => $this['table']->capacity,
                'status' => $this['table']->status,
                'qr_token' => $this['table']->qr_token,
                'is_active' => $this['table']->is_active,
            ],
        ];
    }
}