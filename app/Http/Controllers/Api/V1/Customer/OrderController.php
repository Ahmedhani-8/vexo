<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Customer\PreviewCartRequest;
use App\Http\Requests\Api\V1\Customer\StoreOrderRequest;
use App\Http\Resources\Api\V1\Customer\CartPreviewResource;
use App\Http\Resources\Api\V1\Customer\CheckoutPreviewResource;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Restaurant;
use App\Services\Orders\OrderService;
use App\Services\Customer\CartService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class OrderController extends Controller
{
    public function __construct(
        private readonly CartService $cart,
        private readonly OrderService $orders,
    ) {
    }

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

        $preview = $this->cart->checkoutPreview(
            $restaurant,
            $validated['phone'],
            $validated['table_token'],
            $validated['items']
        );

        return ApiResponse::success(
            new CheckoutPreviewResource($preview),
            'Checkout preview generated.'
        );
    }

    public function store(StoreOrderRequest $request, Restaurant $restaurant)
    {
        $order = $this->orders->createPendingOrder($restaurant, $request->validated());

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items', 'payments'])),
            'Order created.',
            201
        );
    }

    public function show(Restaurant $restaurant, Order $order)
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404);

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items', 'payments'])),
            'Order retrieved.'
        );
    }
}
