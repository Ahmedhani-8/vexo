<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use Illuminate\Validation\Rule;

final class LateNightDealRequest extends \App\Http\Requests\Api\ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;
        return [
            'product_id' => ['required', 'integer', Rule::exists('products', 'id')->where(fn ($q) => $q->where('restaurant_id', $restaurantId)->whereNull('deleted_at'))],
            'discount_percentage' => ['required', 'integer', 'min:1', 'max:90'],
            'available_quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
