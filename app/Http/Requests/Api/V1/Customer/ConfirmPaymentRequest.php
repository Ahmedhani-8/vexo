<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;

final class ConfirmPaymentRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'reference' => ['sometimes', 'nullable', 'string', 'max:255'],
            'metadata' => ['sometimes', 'array'],
        ];
    }
}