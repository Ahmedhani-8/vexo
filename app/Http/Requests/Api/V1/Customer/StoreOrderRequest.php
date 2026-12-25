<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Customer;

use App\Http\Requests\Api\ApiRequest;
use App\Models\Order;
use App\Models\User;
use Illuminate\Validation\Rule;

final class StoreOrderRequest extends ApiRequest
{
    public function prepareForValidation(): void
    {
        $uri = (string) ($this->route()?->uri());

        if (str_contains($uri, 'takeaway/orders')) {
            $this->merge(['order_type' => Order::TYPE_TAKEAWAY]);
        }
    }

    public function rules(): array
    {
        $restaurantId = $this->route('restaurant')?->id;
        $type = (string) $this->input('order_type', Order::TYPE_DINE_IN);

        return array_merge(
            [
                'restaurant_id' => ['prohibited'],
                'order_type' => ['sometimes', 'required', Rule::in(Order::ORDER_TYPES)],
                'customer_name' => ['required', 'string', 'min:1', 'max:100'],
                'phone' => ['required', 'string', 'min:7', 'max:20', 'regex:/^[0-9+\-\s()]+$/'],
                'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
                'items' => ['required', 'array', 'min:1'],
                'items.*.product_id' => [
                    'required_without_all:items.*.offer_id,items.*.late_night_deal_id',
                    'nullable',
                    'integer',
                    'min:1',
                    Rule::exists('products', 'id')->where(fn ($query) => $query->where('restaurant_id', $restaurantId)),
                ],
                'items.*.offer_id' => ['required_without_all:items.*.product_id,items.*.late_night_deal_id', 'nullable', 'integer', 'min:1'],
                'items.*.late_night_deal_id' => ['required_without_all:items.*.product_id,items.*.offer_id', 'nullable', 'integer', 'min:1'],
                'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
                'items.*.notes' => ['nullable', 'string', 'max:500'],
            ],
            $this->channelRules($type, $restaurantId)
        );
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function channelRules(string $type, ?int $restaurantId): array
    {
        if ($type === Order::TYPE_TAKEAWAY) {
            return [
                'table_token' => ['prohibited'],
                'pickup_at' => ['required', 'date'],
                'delivery_zone_id' => ['prohibited'],
                'delivery_address' => ['prohibited'],
            ];
        }

        if ($type === Order::TYPE_DELIVERY) {
            $deliveryUserId = User::role('delivery')
                ->where('status', 'active')
                ->where('delivery_delivery_enabled', true)
                ->orderBy('id')
                ->value('id');

            return [
                'table_token' => ['prohibited'],
                'pickup_at' => ['prohibited'],
                'delivery_zone_id' => [
                    'required',
                    'integer',
                    Rule::exists('delivery_zones', 'id')
                        ->where(fn ($query) => $query
                            ->where('delivery_user_id', $deliveryUserId)
                            ->where('is_active', true)),
                ],
                'delivery_address' => ['required', 'string', 'min:1', 'max:500'],
                'delivery_landmark' => ['nullable', 'string', 'max:255'],
                'delivery_notes' => ['nullable', 'string', 'max:1000'],
                'payment_method' => ['nullable', 'string', 'max:50'],
            ];
        }

        return [
            'table_token' => [
                'required',
                'string',
                'max:100',
                Rule::exists('dining_tables', 'qr_token')
                    ->where(fn ($query) => $query
                        ->where('restaurant_id', $restaurantId)
                        ->where('is_active', true)
                        ->where('status', '!=', 'disabled')
                    ),
            ],
            'pickup_at' => ['prohibited'],
            'delivery_zone_id' => ['prohibited'],
            'delivery_address' => ['prohibited'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.required' => 'Customer phone number is required.',
            'phone.min' => 'Phone number must be at least 7 characters.',
            'phone.max' => 'Phone number must not exceed 20 characters.',
            'phone.regex' => 'Phone number format is invalid.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $restaurant = $this->route('restaurant');

            if ($restaurant && ! $restaurant->is_active) {
                $validator->errors()->add('restaurant', 'This restaurant is currently unavailable.');
            }

            $items = $this->input('items', []);
            $lateNightFlags = collect($items)->map(
                static fn (array $item): bool => ! empty($item['late_night_deal_id'])
            )->unique()->values();

            if ($lateNightFlags->count() > 1) {
                $validator->errors()->add('items', 'Late Night items must be ordered separately from restaurant items.');
            }

            if ($this->lateNightOnly() && $this->input('order_type') === Order::TYPE_DINE_IN) {
                $validator->errors()->add('order_type', 'Late Night items are available for pickup or delivery only.');
            }
        });
    }

    private function lateNightOnly(): bool
    {
        $items = $this->input('items', []);

        return $items !== [] && collect($items)->every(
            static fn (array $item): bool => ! empty($item['late_night_deal_id'])
        );
    }
}
