<?php

declare(strict_types=1);

namespace App\Services\Orders;

use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use App\Services\Restaurants\RestaurantSettingsService;
use Illuminate\Validation\ValidationException;

final class OrderChannelService
{
    public function __construct(
        private readonly OrderService $orders,
        private readonly RestaurantSettingsService $settings,
    ) {}

    public function create(Restaurant $restaurant, array $data): Order
    {
        $type = $this->detectType($data);

        $this->assertChannelEnabled($restaurant, $type, $data);

        return match ($type) {
            Order::TYPE_DINE_IN => $this->orders->createPendingOrder($restaurant, $data),
            Order::TYPE_TAKEAWAY => $this->createTakeaway($restaurant, $data),
            Order::TYPE_DELIVERY => $this->createDelivery($restaurant, $data),
            default => throw new \InvalidArgumentException('Unsupported order type.'),
        };
    }

    public function detectType(array $data): string
    {
        $type = (string) ($data['order_type'] ?? Order::TYPE_DINE_IN);

        if (! in_array($type, Order::ORDER_TYPES, true)) {
            throw new \InvalidArgumentException('Unsupported order type.');
        }

        return $type;
    }

    public function assertChannelEnabled(Restaurant $restaurant, string $type, array $data = []): void
    {
        if ($type === Order::TYPE_DINE_IN) {
            return;
        }

        if ($this->isLateNightOnly($data)) {
            $deliveryUser = $this->deliveryUser();
            $enabled = $type === Order::TYPE_TAKEAWAY
                ? (bool) $deliveryUser?->delivery_takeaway_enabled
                : (bool) $deliveryUser?->delivery_delivery_enabled;

            if (! $enabled) {
                throw ValidationException::withMessages([
                    'order_type' => ['This Late Night ordering channel is not enabled.'],
                ]);
            }

            return;
        }

        $setting = $this->settings->show($restaurant);

        $enabled = match ($type) {
            Order::TYPE_TAKEAWAY => (bool) $setting->enable_takeaway,
            Order::TYPE_DELIVERY => (bool) $setting->enable_delivery,
            default => false,
        };

        if (! $enabled) {
            throw ValidationException::withMessages([
                'order_type' => ['This ordering channel is not enabled for this restaurant.'],
            ]);
        }
    }

    private function createTakeaway(Restaurant $restaurant, array $data): Order
    {
        return $this->orders->createChannelOrder($restaurant, $data, [
            'order_type' => Order::TYPE_TAKEAWAY,
            'table_id' => null,
            'source' => 'web',
            'pickup_at' => $data['pickup_at'],
            'is_late_night' => $this->isLateNightOnly($data),
            'delivery_user_id' => $this->isLateNightOnly($data) ? $this->deliveryUser()?->id : null,
        ]);
    }

    private function createDelivery(Restaurant $restaurant, array $data): Order
    {
        $lateNight = $this->isLateNightOnly($data);
        $deliveryUser = $this->deliveryUser();
        $zone = \App\Models\DeliveryZone::query()
            ->where('delivery_user_id', $deliveryUser?->id)
            ->where('is_active', true)
            ->find((int) $data['delivery_zone_id']);

        if ($zone === null) {
            throw ValidationException::withMessages([
                'delivery_zone_id' => ['Selected delivery zone is invalid or unavailable.'],
            ]);
        }

        $minimumOrderAmount = max(
            (float) $zone->minimum_order_amount,
            (float) $this->settings->show($restaurant)->minimum_delivery_order,
        );

        return $this->orders->createChannelOrder($restaurant, $data, [
            'order_type' => Order::TYPE_DELIVERY,
            'table_id' => null,
            'source' => 'web',
            'delivery_zone_id' => $zone->id,
            'delivery_address' => $data['delivery_address'],
            'delivery_landmark' => $data['delivery_landmark'] ?? null,
            'delivery_notes' => $data['delivery_notes'] ?? null,
            'delivery_fee' => (string) $zone->fee,
            'delivery_status' => Order::DELIVERY_STATUS_PENDING,
            'payment_method' => $data['payment_method'] ?? null,
            'is_late_night' => $lateNight,
            'delivery_user_id' => $deliveryUser?->id,
        ], $minimumOrderAmount > 0 ? $minimumOrderAmount : null);
    }

    private function isLateNightOnly(array $data): bool
    {
        $items = $data['items'] ?? [];

        return $items !== [] && collect($items)->every(
            static fn (array $item): bool => ! empty($item['late_night_deal_id'])
        );
    }

    private function deliveryUser(): ?User
    {
        return User::role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->orderBy('id')
            ->first();
    }
}
