<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;

final class UpdateOrderCustomerRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'min:1', 'max:100'],
            'phone' => ['required', 'string', 'min:7', 'max:20', 'regex:/^[0-9+\-\s()]+$/'],
        ];
    }
}
