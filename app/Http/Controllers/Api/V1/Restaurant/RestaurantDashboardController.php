<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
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
        $revenueByDay = $this->getRevenueByDay($restaurant);
        $ordersByDay = $this->getOrdersByDay($restaurant);
        $ordersByStatus = $this->getOrdersByStatus($restaurant);
        $recentOrders = $this->getRecentOrders($restaurant);
        $popularProducts = $this->getPopularProducts($restaurant);

        return ApiResponse::success([
            'stats' => $stats,
            'revenue_by_day' => $revenueByDay,
            'orders_by_day' => $ordersByDay,
            'orders_by_status' => $ordersByStatus,
            'recent_orders' => $recentOrders,
            'popular_products' => $popularProducts,
        ], 'Restaurant dashboard.');
    }

    private function getStats(Restaurant $restaurant): array
    {
        $orders = $restaurant->orders();

        return [
            'total_orders' => $orders->count(),
            'revenue' => (float) $orders->where('payment_status', 'paid')->sum('total'),
            'pending_orders' => $orders->where('order_status', Order::STATUS_PENDING)->count(),
            'confirmed_orders' => $orders->where('order_status', Order::STATUS_CONFIRMED)->count(),
            'preparing_orders' => $orders->where('order_status', Order::STATUS_PREPARING)->count(),
            'ready_orders' => $orders->where('order_status', Order::STATUS_READY)->count(),
            'completed_orders' => $orders->where('order_status', Order::STATUS_COMPLETED)->count(),
            'cancelled_orders' => $orders->where('order_status', Order::STATUS_CANCELLED)->count(),
            'products_count' => $restaurant->products()->count(),
            'tables_count' => $restaurant->tables()->count(),
            'categories_count' => $restaurant->categories()->count(),
        ];
    }

    private function getRevenueByDay(Restaurant $restaurant): array
    {
        $days = 30;
        $startDate = Carbon::now()->subDays($days - 1)->startOfDay();
        $endDate = Carbon::now()->endOfDay();

        $data = $restaurant->orders()
            ->where('payment_status', 'paid')
            ->where('placed_at', '>=', $startDate)
            ->where('placed_at', '<=', $endDate)
            ->select(
                DB::raw("DATE(placed_at) as date"),
                DB::raw('SUM(total) as revenue')
            )
            ->groupBy(DB::raw("DATE(placed_at)"))
            ->pluck('revenue', 'date')
            ->toArray();

        $result = [];
        for ($i = $days - 1; $i >= 0; --$i) {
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
            ->where('placed_at', '<=', $endDate)
            ->select(
                DB::raw("DATE(placed_at) as date"),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy(DB::raw("DATE(placed_at)"))
            ->pluck('count', 'date')
            ->toArray();

        $result = [];
        for ($i = $days - 1; $i >= 0; --$i) {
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
            ->with('table')
            ->latest('placed_at')
            ->limit(10)
            ->get()
            ->map(fn (Order $order) => [
                'order_number' => $order->order_number,
                'table' => $order->table?->name ?? 'Walk-in',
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
            ->where('orders.payment_status', 'paid')
            ->select(
                'order_items.product_name_snapshot as name',
                DB::raw('SUM(order_items.quantity) as quantity_sold'),
                DB::raw('SUM(order_items.line_total) as revenue')
            )
            ->groupBy('order_items.product_name_snapshot')
            ->orderByDesc('quantity_sold')
            ->limit(10)
            ->get()
            ->map(fn ($item) => [
                'name' => $item->name,
                'quantity_sold' => (int) $item->quantity_sold,
                'revenue' => (float) $item->revenue,
            ])
            ->toArray();
    }
}
