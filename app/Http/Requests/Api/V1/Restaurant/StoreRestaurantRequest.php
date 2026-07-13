<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;

final class StoreRestaurantRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'owner_user_id' => ['sometimes', 'integer', 'exists:users,id'],
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash', 'unique:restaurants,slug'],
            'logo' => ['sometimes', 'nullable', 'file', 'image', 'max:2048'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'timezone' => ['sometimes', 'string', 'max:100'],
            'default_locale' => ['sometimes', 'string', 'max:10', 'in:en,ar'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
