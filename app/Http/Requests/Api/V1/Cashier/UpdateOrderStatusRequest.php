<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Cashier;

use App\Http\Requests\Api\ApiRequest;
use App\Models\Order;

final class UpdateOrderStatusRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', 'in:' . implode(',', [
                Order::STATUS_PENDING,
                Order::STATUS_CONFIRMED,
                Order::STATUS_PREPARING,
                Order::STATUS_READY,
                Order::STATUS_COMPLETED,
                Order::STATUS_CANCELLED,
            ])],
        ];
    }
}