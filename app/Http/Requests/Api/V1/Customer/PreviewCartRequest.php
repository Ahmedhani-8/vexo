<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class PreviewCartRequest extends ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;

        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => [
                'required_without_all:items.*.offer_id,items.*.late_night_deal_id',
                'nullable',
                'integer',
                'min:1',
                Rule::exists('products', 'id')->where(fn ($query) => $query->where('restaurant_id', $restaurantId)),
            ],
            'items.*.offer_id' => ['required_without_all:items.*.product_id,items.*.late_night_deal_id', 'nullable', 'integer', 'min:1'],
            'items.*.late_night_deal_id' => ['required_without_all:items.*.product_id,items.*.offer_id', 'nullable', 'integer', 'min:1'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
