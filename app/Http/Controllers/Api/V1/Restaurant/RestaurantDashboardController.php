<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class RestaurantDashboardController extends Controller
{
    public function show(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $stats = $this->getStats($restaurant);
        $onlineOrdering = $this->getOnlineOrderingStats($restaurant);
        $revenueByDay = $this->getRevenueByDay($restaurant);
        $ordersByDay = $this->getOrdersByDay($restaurant);
        $ordersByStatus = $this->getOrdersByStatus($restaurant);
        $recentOrders = $this->getRecentOrders($restaurant);
        $popularProducts = $this->getPopularProducts($restaurant);

        return ApiResponse::success([
            'stats' => $stats,
            'online_ordering' => $onlineOrdering,
            'revenue_by_day' => $revenueByDay,
            'orders_by_day' => $ordersByDay,
            'orders_by_status' => $ordersByStatus,
            'recent_orders' => $recentOrders,
            'popular_products' => $popularProducts,
        ], 'Restaurant dashboard.');
    }

    private function getStats(Restaurant $restaurant): array
    {
        return [
            'total_orders' => $restaurant->orders()->where('is_late_night', false)->count(),
            'revenue' => (float) $restaurant->orders()->where('is_late_night', false)->where('payment_status', 'paid')->sum('total'),
            'pending_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_PENDING)->count(),
            'confirmed_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_CONFIRMED)->count(),
            'preparing_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_PREPARING)->count(),
            'ready_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_READY)->count(),
            'completed_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_COMPLETED)->count(),
            'cancelled_orders' => $restaurant->orders()->where('is_late_night', false)->where('order_status', Order::STATUS_CANCELLED)->count(),
            'products_count' => $restaurant->products()->count(),
            'tables_count' => $restaurant->tables()->count(),
            'categories_count' => $restaurant->categories()->count(),
        ];
    }

    private function getOnlineOrderingStats(Restaurant $restaurant): array
    {
        $startOfDay = Carbon::now()->startOfDay();
        $endOfDay = Carbon::now()->endOfDay();

        $orders = $restaurant->orders()
            ->where('source', 'web')
            ->where('is_late_night', false)
            ->whereIn('order_type', [Order::TYPE_TAKEAWAY, Order::TYPE_DELIVERY])
            ->where('placed_at', '>=', $startOfDay)
            ->where('placed_at', '<=', $endOfDay);
        $walletOrders = $restaurant->orders()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->whereNotNull('delivery_user_id')
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->when($restaurant->wallet_reset_at !== null, fn ($query) => $query->where('placed_at', '>', $restaurant->wallet_reset_at));

        $todayOrders = (clone $orders)->count();
        $todayRevenue = (float) (clone $orders)->where('payment_status', 'paid')->sum('total');
        $acceptedOrders = (clone $walletOrders)
            ->where('source', 'web')
            ->where('is_late_night', false)
            ->whereIn('order_type', [Order::TYPE_TAKEAWAY, Order::TYPE_DELIVERY])
            ->whereNotNull('delivery_user_id')
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->with(['items.product.images', 'deliveryZone', 'payments', 'restaurant:id,name,slug'])
            ->latest('placed_at')
            ->limit(10)
            ->get();
        $walletBalance = (float) (clone $walletOrders)->sum('subtotal');

        return [
            'today_orders' => $todayOrders,
            'today_revenue' => $todayRevenue,
            'average_order_value' => $todayOrders > 0 ? round($todayRevenue / $todayOrders, 2) : 0.0,
            'pickup_orders' => (clone $orders)->where('order_type', Order::TYPE_TAKEAWAY)->count(),
            'delivery_orders' => (clone $orders)->where('order_type', Order::TYPE_DELIVERY)->count(),
            'pending_orders' => (clone $orders)->where('order_status', Order::STATUS_PENDING)->count(),
            'completed_orders' => (clone $orders)->where('order_status', Order::STATUS_COMPLETED)->count(),
            'cancelled_orders' => (clone $orders)->where('order_status', Order::STATUS_CANCELLED)->count(),
            'wallet_balance' => round($walletBalance, 2),
            'notifications' => OrderResource::collection($acceptedOrders)->resolve(request()),
        ];
    }

    private function getRevenueByDay(Restaurant $restaurant): array
    {
        $days = 30;
        $startDate = Carbon::now()->subDays($days - 1)->startOfDay();
        $endDate = Carbon::now()->endOfDay();

        $data = $restaurant->orders()
            ->where('payment_status', 'paid')
            ->where('is_late_night', false)
            ->where('placed_at', '>=', $startDate)
            ->where('is_late_night', false)
            ->where('placed_at', '<=', $endDate)
            ->select(
                DB::raw('DATE(placed_at) as date'),
                DB::raw('SUM(subtotal) as revenue')
            )
            ->groupBy(DB::raw('DATE(placed_at)'))
            ->pluck('revenue', 'date')
            ->toArray();

        $result = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i)->format('Y-m-d');
            $result[] = [
                'date' => $date,
                'revenue' => (float) ($data[$date] ?? 0),
            ];
        }

        return $result;
    }

    private function getOrdersByDay(Restaurant $restaurant): array
    {
        $days = 30;
        $startDate = Carbon::now()->subDays($days - 1)->startOfDay();
        $endDate = Carbon::now()->endOfDay();

        $data = $restaurant->orders()
            ->where('placed_at', '>=', $startDate)
            ->where('is_late_night', false)
            ->where('placed_at', '<=', $endDate)
            ->select(
                DB::raw('DATE(placed_at) as date'),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy(DB::raw('DATE(placed_at)'))
            ->pluck('count', 'date')
            ->toArray();

        $result = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i)->format('Y-m-d');
            $result[] = [
                'date' => $date,
                'count' => (int) ($data[$date] ?? 0),
            ];
        }

        return $result;
    }

    private function getOrdersByStatus(Restaurant $restaurant): array
    {
        $data = $restaurant->orders()
            ->select('order_status', DB::raw('COUNT(*) as count'))
            ->where('is_late_night', false)
            ->groupBy('order_status')
            ->pluck('count', 'order_status')
            ->toArray();

        return [
            'pending' => (int) ($data[Order::STATUS_PENDING] ?? 0),
            'confirmed' => (int) ($data[Order::STATUS_CONFIRMED] ?? 0),
            'preparing' => (int) ($data[Order::STATUS_PREPARING] ?? 0),
            'ready' => (int) ($data[Order::STATUS_READY] ?? 0),
            'completed' => (int) ($data[Order::STATUS_COMPLETED] ?? 0),
            'cancelled' => (int) ($data[Order::STATUS_CANCELLED] ?? 0),
        ];
    }

    private function getRecentOrders(Restaurant $restaurant): array
    {
        return $restaurant->orders()
            ->where('is_late_night', false)
            ->with('table')
            ->orderBy('placed_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get()
            ->map(fn (Order $order) => [
                'order_number' => $order->order_number,
                'table' => $order->table?->name ?? match ($order->order_type) {
                    Order::TYPE_TAKEAWAY => 'Pickup',
                    Order::TYPE_DELIVERY => 'Delivery',
                    default => 'Walk-in',
                },
                'customer_name' => $order->customer_name ?? 'Guest',
                'total' => (float) $order->total,
                'order_status' => $order->order_status,
                'payment_status' => $order->payment_status,
                'placed_at' => $order->placed_at?->toISOString(),
            ])
            ->toArray();
    }

    private function getPopularProducts(Restaurant $restaurant): array
    {
        return DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.restaurant_id', $restaurant->id)
            ->where('orders.is_late_night', false)
            ->where('orders.payment_status', 'paid')
            ->select(
                'order_items.product_name_snapshot as name',
                DB::raw('SUM(order_items.quantity) as quantity_sold'),
                DB::raw('SUM(order_items.line_total) as revenue'),
                DB::raw('MAX(order_items.unit_price_snapshot) as price')
            )
            ->groupBy('order_items.product_name_snapshot')
            ->orderByDesc('quantity_sold')
            ->orderByDesc('revenue')
            ->limit(10)
            ->get()
            ->map(fn ($item) => [
                'name' => $item->name,
                'quantity_sold' => (int) $item->quantity_sold,
                'revenue' => (float) $item->revenue,
                'price' => (float) $item->price,
            ])
            ->toArray();
    }
}
