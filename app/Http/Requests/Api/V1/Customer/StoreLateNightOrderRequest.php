<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class StoreLateNightOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $deliveryUserId = User::role('delivery')->where('status', 'active')->value('id');

        return [
            'order_type' => ['required', Rule::in([Order::TYPE_DELIVERY])],
            'customer_name' => ['required', 'string', 'min:1', 'max:100'],
            'phone' => ['required', 'string', 'min:7', 'max:20', 'regex:/^[0-9+\-\s()]+$/'],
            'delivery_zone_id' => [
                'required',
                'integer',
                Rule::exists('delivery_zones', 'id')->where(fn ($query) => $query
                    ->where('is_active', true)
                    ->where('delivery_user_id', $deliveryUserId)),
            ],
            'delivery_address' => ['required', 'string', 'min:1', 'max:500'],
            'delivery_landmark' => ['nullable', 'string', 'max:255'],
            'delivery_notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.late_night_deal_id' => ['required', 'integer', 'min:1'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (User::role('delivery')->where('status', 'active')->doesntExist()) {
                $validator->errors()->add('order_type', 'Late Night delivery is currently unavailable.');
            }
        });
    }
}
