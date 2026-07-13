<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Customer;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class CartPreviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'restaurant' => [
                'id' => $this['restaurant']->id,
                'name' => $this['restaurant']->name,
                'slug' => $this['restaurant']->slug,
                'currency' => $this['summary']['currency'],
            ],
            'table_token' => $this['table_token'],
            'table' => $this['table'] ? [
                'id' => $this['table']->id,
                'name' => $this['table']->name,
                'table_number' => $this['table']->table_number,
            ] : null,
            'phone' => $this['phone'],
            'items' => array_map(static function (array $item): array {
                return [
                    'product_id' => $item['product_id'],
                    'product_name' => $item['product_name'],
                    'unit_price' => $item['unit_price'],
                    'quantity' => $item['quantity'],
                    'line_total' => $item['line_total'],
                    'notes' => $item['notes'],
                    'product' => [
                        'id' => $item['product']->id,
                        'name' => $item['product']->name,
                        'slug' => $item['product']->slug,
                    ],
                ];
            }, $this['items']),
            'summary' => $this['summary'],
        ];
    }
}