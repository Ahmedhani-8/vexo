<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Models\LateNightDeal;
use App\Models\Order;
use App\Support\Api\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

final class DashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        abort_unless($user?->hasRole('delivery'), 403);

        $orders = Order::query()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->whereNull('archived_at')
            ->where(function (Builder $query) use ($user): void {
                $query->whereNull('delivery_user_id')
                    ->orWhere('delivery_user_id', $user->id);
            })
            ->whereDoesntHave('deliveryRejections', fn (Builder $query) => $query->where('delivery_user_id', $user->id));
        $walletBalance = (float) Order::query()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->where('delivery_user_id', $user->id)
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->sum('subtotal');

        return ApiResponse::success([
            'stats' => [
                'total_orders' => (clone $orders)->count(),
                'today_orders' => (clone $orders)->whereDate('placed_at', today())->count(),
                'pending_orders' => (clone $orders)->where('order_status', Order::STATUS_PENDING)->count(),
                'accepted_orders' => (clone $orders)->whereIn('order_status', [Order::STATUS_CONFIRMED, Order::STATUS_PREPARING, Order::STATUS_READY])->count(),
                'completed_orders' => (clone $orders)->where('order_status', Order::STATUS_COMPLETED)->count(),
                'home_project_orders' => (clone $orders)->where('is_home_project', true)->count(),
                'unpaid_orders' => (clone $orders)->where('is_home_project', true)->where('payment_status', '!=', Order::PAYMENT_STATUS_PAID)->count(),
                'available_products' => LateNightDeal::query()->where('is_active', true)->where('remaining_quantity', '>', 0)->count(),
                'wallet_balance' => round($walletBalance, 2),
            ],
        ]);
    }
}
