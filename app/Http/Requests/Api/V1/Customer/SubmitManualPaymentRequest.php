<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Models\Order;
use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;

final class SubmitManualPaymentRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'payment_method' => ['required', Rule::in(['transfer'])],
            'account_name' => ['required_if:payment_method,transfer', 'nullable', 'string', 'max:120'],
            'payment_phone' => ['required_if:payment_method,transfer', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'receipt' => ['required_if:payment_method,transfer', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $order = $this->route('order');

            if ($order instanceof Order && ! in_array($order->order_type, [Order::TYPE_DINE_IN, Order::TYPE_TAKEAWAY, Order::TYPE_DELIVERY], true)) {
                $validator->errors()->add('payment_method', 'Mobile transfer payment is not available for this order.');
            }
        });
    }
}
