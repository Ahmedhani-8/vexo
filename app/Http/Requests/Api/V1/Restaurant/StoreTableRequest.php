<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class StoreTableRequest extends ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;

        return [
            'table_number' => [
                'required',
                'integer',
                'min:1',
                Rule::unique('dining_tables', 'table_number')->where(fn ($query) => $query->where('restaurant_id', $restaurantId)),
            ],
            'name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'capacity' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'zone' => ['sometimes', 'nullable', 'string', 'max:100'],
            'status' => ['sometimes', 'string', Rule::in(['available', 'occupied', 'disabled'])],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
