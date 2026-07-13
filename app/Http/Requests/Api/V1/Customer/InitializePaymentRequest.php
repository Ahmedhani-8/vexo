<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;

final class InitializePaymentRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'metadata' => ['sometimes', 'array'],
        ];
    }
}