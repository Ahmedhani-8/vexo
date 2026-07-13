<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class StoreOrderRequest extends ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;

        return [
            'customer_name' => ['required', 'string', 'min:1', 'max:100'],
            'phone' => ['required', 'string', 'min:7', 'max:20', 'regex:/^[0-9+\-\s()]+$/'],
            'table_token' => [
                'required',
                'string',
                'max:100',
                Rule::exists('dining_tables', 'qr_token')
                    ->where(fn ($query) => $query
                        ->where('restaurant_id', $restaurantId)
                        ->where('is_active', true)
                        ->where('status', '!=', 'disabled')
                    ),
            ],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => [
                'required',
                'integer',
                'min:1',
                Rule::exists('products', 'id')->where(fn ($query) => $query->where('restaurant_id', $restaurantId)),
            ],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}