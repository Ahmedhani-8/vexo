<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Cashier;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Cashier\UpdateOrderStatusRequest;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Restaurant;
use App\Services\Orders\OrderService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $orders = $this->orders->queue($restaurant, $request->only(['search', 'status', 'per_page', 'order_type']));

        return ApiResponse::paginate(
            OrderResource::collection($orders)->resolve($request),
            $orders,
            'Cashier queue retrieved.'
        );
    }

    public function statusCounts(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $counts = $this->orders->statusCounts($restaurant);

        return ApiResponse::success($counts, 'Status counts retrieved.');
    }

    public function show(Request $request, Restaurant $restaurant, Order $order)
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404);
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items', 'payments'])),
            'Cashier order retrieved.'
        );
    }

    public function updateStatus(UpdateOrderStatusRequest $request, Restaurant $restaurant, Order $order)
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404);
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        try {
            $order = $this->orders->updateStatus($order, $request->validated()['status']);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        return ApiResponse::success(
            OrderResource::make($order->load(['table', 'items', 'payments'])),
            'Order status updated.'
        );
    }
}
