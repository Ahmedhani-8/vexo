<?php

declare(strict_types=1);

namespace App\Services\Orders;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Restaurant;
use App\Repositories\Contracts\OrderRepositoryInterface;
use App\Services\Customer\CartService;
use App\Support\Orders\OrderNumberGenerator;
use App\Support\Orders\OrderStatusWorkflow;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

final class OrderService
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly OrderRepositoryInterface $orders,
        private readonly OrderNumberGenerator $orderNumbers,
        private readonly OrderStatusWorkflow $workflow,
        private readonly RestaurantContextResolver $resolver,
    ) {
    }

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
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($preview['items'] as $item) {
                $order->items()->create([
                    'restaurant_id' => $restaurant->id,
                    'product_id' => $item['product_id'],
                    'product_name_snapshot' => $item['product_name'],
                    'unit_price_snapshot' => $item['unit_price'],
                    'quantity' => $item['quantity'],
                    'line_total' => $item['line_total'],
                    'notes' => $item['notes'] ?? null,
                ]);
            }

            return $this->orders->loadRelations($order);
        });
    }

    public function queue(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        return $this->orders->paginateQueue($restaurant, $filters);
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

        return $this->orders->update($order, $payload);
    }
}