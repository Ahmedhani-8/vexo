<?php

declare(strict_types=1);

namespace App\Services\Orders;

use App\Models\Order;
use App\Models\Restaurant;
use App\Models\LateNightDeal;
use App\Models\Payment;
use App\Models\User;
use App\Repositories\Contracts\OrderRepositoryInterface;
use App\Services\Customer\CartService;
use App\Support\Orders\OrderNumberGenerator;
use App\Support\Orders\OrderStatusWorkflow;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class OrderService
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly OrderRepositoryInterface $orders,
        private readonly OrderNumberGenerator $orderNumbers,
        private readonly OrderStatusWorkflow $workflow,
        private readonly RestaurantContextResolver $resolver,
    ) {}

    public function createPendingOrder(Restaurant $restaurant, array $data): Order
    {
        $preview = $this->cartService->checkoutPreview(
            $restaurant,
            (string) $data['phone'],
            (string) $data['table_token'],
            $data['items']
        );

        $table = $this->resolver->resolveByToken((string) $data['table_token']);

        return DB::transaction(function () use ($restaurant, $data, $preview, $table): Order {
            $order = $this->orders->create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $table?->id,
                'customer_name' => $data['customer_name'],
                'customer_phone' => $data['phone'],
                'order_number' => $this->orderNumbers->generate(),
                'subtotal' => $preview['summary']['subtotal'],
                'discount_total' => '0.00',
                'tax_total' => $preview['summary']['tax'],
                'service_charge_total' => $preview['summary']['service_charge'],
                'total' => $preview['summary']['total'],
                'payment_status' => Order::PAYMENT_STATUS_PENDING,
                'order_status' => Order::STATUS_PENDING,
                'source' => 'qr',
                'order_type' => Order::TYPE_DINE_IN,
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);
            $this->issueCustomerAccessToken($order);

            $this->createItems($order, $restaurant, $preview['items']);

            return $this->orders->loadRelations($order);
        });
    }

    public function createChannelOrder(Restaurant $restaurant, array $data, array $payload, ?float $minimumOrderAmount = null): Order
    {
        $preview = $this->cartService->preview($restaurant, $data['items']);

        if ($minimumOrderAmount !== null && ((float) $preview['summary']['subtotal']) < $minimumOrderAmount) {
            throw ValidationException::withMessages([
                'delivery_zone_id' => [
                    'A minimum order of '.number_format($minimumOrderAmount, 2, '.', '').' is required for this delivery zone.',
                ],
            ]);
        }

        $deliveryFee = isset($payload['delivery_fee']) ? (string) $payload['delivery_fee'] : '0.00';
        $total = bcadd((string) $preview['summary']['total'], $deliveryFee, 2);

        return DB::transaction(function () use ($restaurant, $data, $payload, $preview, $deliveryFee, $total): Order {
            $order = $this->orders->create(array_merge([
                'restaurant_id' => $restaurant->id,
                'customer_name' => $data['customer_name'] ?? null,
                'customer_phone' => $data['phone'],
                'order_number' => $this->orderNumbers->generate(),
                'subtotal' => $preview['summary']['subtotal'],
                'discount_total' => '0.00',
                'tax_total' => $preview['summary']['tax'],
                'service_charge_total' => $preview['summary']['service_charge'],
                'total' => $total,
                'delivery_fee' => $deliveryFee,
                'payment_status' => Order::PAYMENT_STATUS_PENDING,
                'order_status' => Order::STATUS_PENDING,
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ], $payload));
            $this->issueCustomerAccessToken($order);

            $this->createItems($order, $restaurant, $preview['items']);

            return $this->orders->loadRelations($order);
        });
    }

    public function createLateNightDeliveryOrder(array $data): Order
    {
        $deliveryUser = User::role('delivery')->where('status', 'active')->firstOrFail();

        return DB::transaction(function () use ($data, $deliveryUser): Order {
            $zone = $deliveryUser->deliveryZones()
                ->where('is_active', true)
                ->lockForUpdate()
                ->find((int) $data['delivery_zone_id']);

            if ($zone === null) {
                throw ValidationException::withMessages([
                    'delivery_zone_id' => ['Selected delivery zone is invalid or unavailable.'],
                ]);
            }

            $dealIds = collect($data['items'])->pluck('late_night_deal_id')->map(fn ($id) => (int) $id);
            $deals = LateNightDeal::query()
                ->with(['product', 'restaurant'])
                ->whereIn('id', $dealIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $items = [];
            foreach ($data['items'] as $item) {
                $deal = $deals->get((int) $item['late_night_deal_id']);
                $quantity = (int) $item['quantity'];
                if ($deal === null || ! $deal->isEligible(now()) || $quantity > $deal->remaining_quantity) {
                    throw ValidationException::withMessages(['items' => ['A Late Night item expired or is no longer available.']]);
                }

                $unitPrice = (float) $deal->discountedPrice();
                $subtotal += $unitPrice * $quantity;
                $deal->decrement('remaining_quantity', $quantity);
                $items[] = ['deal' => $deal, 'quantity' => $quantity, 'notes' => $item['notes'] ?? null, 'unit_price' => $unitPrice];
            }

            if ($zone->minimum_order_amount > 0 && $subtotal < (float) $zone->minimum_order_amount) {
                throw ValidationException::withMessages([
                    'delivery_zone_id' => ['A minimum order of '.number_format((float) $zone->minimum_order_amount, 2, '.', '').' is required for this delivery zone.'],
                ]);
            }

            $restaurant = $items[0]['deal']->restaurant;
            $deliveryFee = (float) $zone->fee;
            $order = $this->orders->create([
                'restaurant_id' => $restaurant->id,
                'customer_name' => $data['customer_name'],
                'customer_phone' => $data['phone'],
                'order_number' => $this->orderNumbers->generate(),
                'subtotal' => number_format($subtotal, 2, '.', ''),
                'discount_total' => '0.00',
                'tax_total' => '0.00',
                'service_charge_total' => '0.00',
                'total' => number_format($subtotal + $deliveryFee, 2, '.', ''),
                'delivery_fee' => number_format($deliveryFee, 2, '.', ''),
                'payment_status' => Order::PAYMENT_STATUS_PENDING,
                'order_status' => Order::STATUS_PENDING,
                'source' => 'web',
                'order_type' => Order::TYPE_DELIVERY,
                'is_late_night' => true,
                'delivery_user_id' => $deliveryUser->id,
                'delivery_zone_id' => $zone->id,
                'delivery_address' => $data['delivery_address'],
                'delivery_landmark' => $data['delivery_landmark'] ?? null,
                'delivery_notes' => $data['delivery_notes'] ?? null,
                'payment_method' => $data['payment_method'] ?? null,
                'delivery_status' => Order::DELIVERY_STATUS_PENDING,
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);
            $this->issueCustomerAccessToken($order);

            foreach ($items as $item) {
                $deal = $item['deal'];
                $order->items()->create([
                    'restaurant_id' => $deal->restaurant_id,
                    'product_id' => $deal->product_id,
                    'late_night_deal_id' => $deal->id,
                    'product_name_snapshot' => $deal->product?->name ?? 'Late Night item',
                    'unit_price_snapshot' => number_format($item['unit_price'], 2, '.', ''),
                    'original_price_snapshot' => $deal->product?->price,
                    'discount_percentage_snapshot' => $deal->discount_percentage,
                    'quantity' => $item['quantity'],
                    'line_total' => number_format($item['unit_price'] * $item['quantity'], 2, '.', ''),
                    'notes' => $item['notes'],
                ]);
            }

            return $this->orders->loadRelations($order);
        });
    }

    private function issueCustomerAccessToken(Order $order): void
    {
        $token = Str::random(64);
        $order->forceFill(['customer_access_token_hash' => hash('sha256', $token)])->saveQuietly();
        $order->setAttribute('customer_access_token', $token);
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     */
    private function createItems(Order $order, Restaurant $restaurant, array $items): void
    {
        foreach ($items as $item) {
            $deal = null;
            if (! empty($item['late_night_deal_id'])) {
                $deal = LateNightDeal::query()->with(['product', 'restaurant.settings'])
                    ->where('restaurant_id', $restaurant->id)
                    ->lockForUpdate()->find((int) $item['late_night_deal_id']);
                $quantity = (int) $item['quantity'];
                if (! $deal?->isEligible(now()) || $quantity > $deal->remaining_quantity) {
                    throw ValidationException::withMessages(['items' => ['A Late Night Deal expired or sold out before checkout.']]);
                }
                $deal->decrement('remaining_quantity', $quantity);
                $item['unit_price'] = $deal->discountedPrice();
                $item['line_total'] = number_format((float) $item['unit_price'] * $quantity, 2, '.', '');
                $item['original_price'] = $deal->product->price;
                $item['discount_percentage'] = $deal->discount_percentage;
            }
            $order->items()->create([
                'restaurant_id' => $restaurant->id,
                'product_id' => $item['product_id'],
                'restaurant_offer_id' => $item['restaurant_offer_id'] ?? null,
                'late_night_deal_id' => $item['late_night_deal_id'] ?? null,
                'product_name_snapshot' => $item['product_name'],
                'offer_name_snapshot' => $item['offer_name'] ?? null,
                'offer_items_snapshot' => $item['offer_items'] ?? null,
                'unit_price_snapshot' => $item['unit_price'],
                'original_price_snapshot' => $item['original_price'] ?? null,
                'discount_percentage_snapshot' => $item['discount_percentage'] ?? null,
                'quantity' => $item['quantity'],
                'line_total' => $item['line_total'],
                'notes' => $item['notes'] ?? null,
            ]);
        }
    }

    public function queue(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        return $this->orders->paginateQueue($restaurant, $filters);
    }

    public function statusCounts(Restaurant $restaurant): array
    {
        return $this->orders->statusCounts($restaurant);
    }

    public function show(Restaurant $restaurant, int $id): ?Order
    {
        return $this->orders->findForRestaurant($restaurant, $id);
    }

    public function updateStatus(Order $order, string $status): Order
    {
        $this->workflow->assertCanTransition($order->order_status, $status);

        $payload = ['order_status' => $status];

        if ($status === Order::STATUS_COMPLETED) {
            $payload['completed_at'] = now();
        }

        return DB::transaction(function () use ($order, $payload, $status): Order {
            if ($status === Order::STATUS_CANCELLED) {
                $order->load('items');
                foreach ($order->items as $item) {
                    if ($item->late_night_deal_id) {
                        LateNightDeal::query()->whereKey($item->late_night_deal_id)->lockForUpdate()->increment('remaining_quantity', $item->quantity);
                    }
                }
            }
            $updatedOrder = $this->orders->update($order, $payload);

            if ($status === Order::STATUS_CONFIRMED) {
                $manualPayment = $updatedOrder->payments()
                    ->where('provider', 'manual_transfer')
                    ->where('status', Payment::STATUS_PENDING)
                    ->latest('id')
                    ->first();

                if ($manualPayment !== null) {
                    $manualPayment->update([
                        'status' => Payment::STATUS_PAID,
                        'paid_at' => now(),
                    ]);
                    $updatedOrder->update([
                        'payment_status' => Order::PAYMENT_STATUS_PAID,
                    ]);
                    $updatedOrder->refresh();
                }
            }

            return $updatedOrder;
        });
    }
}
