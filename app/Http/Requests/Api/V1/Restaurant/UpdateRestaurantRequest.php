<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class UpdateRestaurantRequest extends ApiRequest
{
    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                'alpha_dash',
                Rule::unique('restaurants', 'slug')->ignore($restaurantId),
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'address' => ['sometimes', 'nullable', 'string'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'country' => ['sometimes', 'nullable', 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'timezone' => ['sometimes', 'required', 'string', 'max:100'],
            'default_locale' => ['sometimes', 'required', 'string', 'max:10'],
            'is_active' => ['sometimes', 'boolean'],
            'logo' => ['sometimes', 'file', 'image', 'max:2048'],
            'logo_path' => ['sometimes', 'nullable', 'string'],
        ];
    }
}
