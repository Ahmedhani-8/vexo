<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Customer\PreviewCartRequest;
use App\Http\Requests\Api\V1\Customer\StoreOrderRequest;
use App\Http\Requests\Api\V1\Customer\StoreLateNightOrderRequest;
use App\Http\Requests\Api\V1\Customer\UpdateOrderCustomerRequest;
use App\Http\Resources\Api\V1\Customer\CartPreviewResource;
use App\Http\Resources\Api\V1\Customer\CheckoutPreviewResource;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Restaurant;
use App\Services\Customer\CartService;
use App\Services\Orders\OrderChannelService;
use App\Services\Orders\OrderService;
use App\Support\Api\ApiResponse;
use Illuminate\Support\Arr;
use Illuminate\Http\Request;

final class OrderController extends Controller
{
    public function __construct(
        private readonly CartService $cart,
        private readonly OrderService $orders,
        private readonly OrderChannelService $channels,
    ) {}

    public function previewCart(PreviewCartRequest $request, Restaurant $restaurant)
    {
        $validated = $request->validated();

        $preview = $this->cart->preview($restaurant, $validated['items']);

        return ApiResponse::success(
            new CartPreviewResource($preview),
            'Cart preview generated.'
        );
    }

    public function previewCheckout(StoreOrderRequest $request, Restaurant $restaurant)
    {
        $validated = $request->validated();

        $type = (string) Arr::get($validated, 'order_type', Order::TYPE_DINE_IN);

        $this->channels->assertChannelEnabled($restaurant, $type, $validated);

        $preview = $this->cart->checkoutPreview(
            $restaurant,
            $validated['phone'],
            (string) Arr::get($validated, 'table_token', ''),
            $validated['items'],
            $type,
            isset($validated['delivery_zone_id']) ? (int) $validated['delivery_zone_id'] : null
        );

        return ApiResponse::success(
            new CheckoutPreviewResource($preview),
            'Checkout preview generated.'
        );
    }

    public function store(StoreOrderRequest $request, Restaurant $restaurant)
    {
        $order = $this->channels->create($restaurant, $request->validated());

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items.restaurant', 'payments'])),
            'Order created.',
            201
        );
    }

    public function storeTakeaway(StoreOrderRequest $request, Restaurant $restaurant)
    {
        $order = $this->channels->create($restaurant, $request->validated());

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items.restaurant', 'payments'])),
            'Take away order created.',
            201
        );
    }

    public function storeLateNight(StoreLateNightOrderRequest $request)
    {
        $order = $this->orders->createLateNightDeliveryOrder($request->validated());

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items.restaurant', 'payments', 'deliveryZone'])),
            'Late Night delivery order created.',
            201
        );
    }

    public function show(Request $request, Restaurant $restaurant, Order $order)
    {
        $this->authorizeOrderAccess($request, $restaurant, $order);

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items.restaurant', 'payments', 'deliveryZone'])),
            'Order retrieved.'
        );
    }

    public function updateCustomer(UpdateOrderCustomerRequest $request, Restaurant $restaurant, Order $order)
    {
        $this->authorizeOrderAccess($request, $restaurant, $order);
        abort_if($order->payment_status === Order::PAYMENT_STATUS_PAID, 422, 'Paid orders cannot be edited.');

        $order->update($request->validated());

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items.restaurant', 'payments', 'deliveryZone'])),
            'Customer details updated.'
        );
    }

    private function authorizeOrderAccess(Request $request, Restaurant $restaurant, Order $order): void
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404);

        $token = (string) $request->header('X-Order-Access-Token');

        abort_unless(
            filled($token)
                && filled($order->customer_access_token_hash)
                && hash_equals($order->customer_access_token_hash, hash('sha256', $token)),
            404
        );
    }
}
