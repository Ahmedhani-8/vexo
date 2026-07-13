<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class StoreCategoryRequest extends ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'required',
                'string',
                'max:255',
                'alpha_dash',
                Rule::unique('categories', 'slug')->where(fn ($query) => $query->where('restaurant_id', $restaurantId)),
            ],
            'image' => ['sometimes', 'nullable', 'file', 'image', 'max:2048'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
