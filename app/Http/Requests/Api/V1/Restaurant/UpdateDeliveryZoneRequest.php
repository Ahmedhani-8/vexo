<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

final class UpdateDeliveryZoneRequest extends DeliveryZoneRequest
{
    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        $rules = parent::rules();

        foreach ($rules as $field => $constraints) {
            $rules[$field] = array_values(array_filter($constraints, fn (string $rule) => $rule !== 'required'));
            $rules[$field][] = 'sometimes';
        }

        return $rules;
    }
}
