<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DeliveryWalletController extends Controller
{
    public function index(): JsonResponse
    {
        $restaurants = Restaurant::query()
            ->whereIn('type', [Restaurant::TYPE_RESTAURANT, Restaurant::TYPE_HOME_PROJECT])
            ->orderBy('name')
            ->get()
            ->map(function (Restaurant $restaurant): array {
                $orders = $this->walletOrders($restaurant);
                $products = (float) (clone $orders)->sum('subtotal');
                $delivery = (float) (clone $orders)->sum('delivery_fee');

                return [
                    'id' => $restaurant->id,
                    'name' => $restaurant->name,
                    'type' => $restaurant->type,
                    'wallet_reset_at' => $restaurant->wallet_reset_at?->toISOString(),
                    'products_total' => round($products, 2),
                    'delivery_total' => round($delivery, 2),
                    'total' => round($products + $delivery, 2),
                ];
            });

        return ApiResponse::success($restaurants, 'Delivery wallets loaded.');
    }

    public function reset(Request $request, Restaurant $restaurant): JsonResponse
    {
        abort_unless(in_array($restaurant->type, [Restaurant::TYPE_RESTAURANT, Restaurant::TYPE_HOME_PROJECT], true), 404);

        $restaurant->update(['wallet_reset_at' => now()]);

        return ApiResponse::success([
            'id' => $restaurant->id,
            'wallet_reset_at' => $restaurant->wallet_reset_at?->toISOString(),
        ], 'Wallet reset successfully.');
    }

    private function walletOrders(Restaurant $restaurant)
    {
        return $restaurant->orders()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->whereNotNull('delivery_user_id')
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->when($restaurant->wallet_reset_at !== null, fn ($query) => $query->where('placed_at', '>', $restaurant->wallet_reset_at));
    }
}
