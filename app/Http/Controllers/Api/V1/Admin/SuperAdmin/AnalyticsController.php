<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class AnalyticsController extends Controller
{
    public function index(): JsonResponse
    {
        $analyticsOrders = $this->analyticsOrders();
        $totalRevenue = (float) (clone $analyticsOrders)->sum('total');
        $totalOrders = Order::count();
        $averageOrderValue = $totalOrders > 0 ? round($totalRevenue / $totalOrders, 2) : 0;
        $totalRestaurants = Restaurant::count();
        $totalUsers = User::count();

        $revenueOverTime = $this->buildRevenueOverTime();
        $restaurantGrowth = $this->buildRestaurantGrowth();

        $topRestaurants = Restaurant::withCount(['orders' => function ($q): void {
            $this->applyAnalyticsOrderFilter($q);
        }])
            ->withSum(['orders' => function ($q): void {
                $this->applyAnalyticsOrderFilter($q);
            }], 'total')
            ->orderByDesc('orders_sum_total')
            ->take(10)
            ->get()
            ->map(fn (Restaurant $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'type' => $r->type,
                'revenue' => (float) ($r->orders_sum_total ?? 0),
                'orders' => $r->orders_count ?? 0,
            ]);

        $completedOrders = Order::where('order_status', 'completed')->count();
        $conversionRate = $totalOrders > 0 ? round(($completedOrders / $totalOrders) * 100, 1) : 0;

        $activeSubscriptions = Subscription::where('status', Subscription::STATUS_ACTIVE)->count();
        $trialingSubscriptions = Subscription::where('status', Subscription::STATUS_TRIALING)->count();
        $cancelledSubscriptions = Subscription::where('status', Subscription::STATUS_CANCELLED)
            ->where('canceled_at', '>=', now()->subDays(30))
            ->count();

        $mrr = (float) Subscription::where('status', Subscription::STATUS_ACTIVE)
            ->where('billing_period', Subscription::BILLING_MONTHLY)
            ->sum('amount');

        return ApiResponse::success([
            'total_revenue' => $totalRevenue,
            'total_orders' => $totalOrders,
            'average_order_value' => $averageOrderValue,
            'total_restaurants' => $totalRestaurants,
            'total_users' => $totalUsers,
            'revenue_over_time' => $revenueOverTime,
            'restaurant_growth' => $restaurantGrowth,
            'top_restaurants' => $topRestaurants,
            'conversion_rate' => $conversionRate,
            'active_subscriptions' => $activeSubscriptions,
            'trialing_subscriptions' => $trialingSubscriptions,
            'cancelled_subscriptions' => $cancelledSubscriptions,
            'mrr' => $mrr,
        ], 'Analytics loaded.');
    }

    public function lateNight(Request $request): JsonResponse
    {
        $orders = $this->lateNightOrders($request->integer('restaurant_id') ?: null);

        return ApiResponse::success([
            'orders' => $orders->take(25)->values(),
            'total_orders' => $orders->count(),
            'total_revenue' => round((float) $orders->sum('total'), 2),
            'total_delivery_fees' => round((float) $orders->sum('delivery_fee'), 2),
        ], 'Late night analytics loaded.');
    }

    public function exportLateNight(Request $request): StreamedResponse
    {
        $orders = $this->lateNightOrders($request->integer('restaurant_id') ?: null);
        DB::table('delivery_daily_rollovers')->insertOrIgnore([
            'business_date' => today()->toDateString(),
            'rolled_over_at' => now(),
            'rolled_over_by' => $request->user()->id,
        ]);

        return response()->streamDownload(function () use ($orders): void {
            $handle = fopen('php://output', 'wb');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, [
                'Order Number', 'Customer Name', 'Customer Phone', 'Restaurant',
                'Product', 'Original Price', 'Discount %', 'Discounted Price',
                'Delivery Fee', 'Order Total', 'Order Status', 'Placed At',
            ]);

            foreach ($orders as $order) {
                foreach ($order['items'] as $item) {
                    fputcsv($handle, [
                        $order['order_number'],
                        $order['customer_name'],
                        $order['customer_phone'],
                        $order['restaurant_name'],
                        $item['product_name'],
                        $item['original_price'],
                        $item['discount_percentage'],
                        $item['discounted_price'],
                        $order['delivery_fee'],
                        $order['total'],
                        $order['order_status'],
                        $order['placed_at'],
                    ]);
                }

            }
            fclose($handle);
        }, 'late-night-analytics-' . now()->format('Y-m-d') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function deleteLateNight(Request $request): JsonResponse
    {
        if (! DB::table('delivery_daily_rollovers')->whereDate('business_date', today())->exists()) {
            return ApiResponse::error('You must roll over today before deleting late-night orders.', 422);
        }

        $deleted = Order::query()
            ->where('is_late_night', true)
            ->update(['archived_at' => now()]);

        return ApiResponse::success(['deleted_orders' => $deleted], 'Late-night orders archived.');
    }

    private function lateNightOrders(?int $restaurantId = null)
    {
        return Order::query()
            ->where('is_late_night', true)
            ->whereNull('archived_at')
            ->when($restaurantId, fn ($query) => $query->whereHas('items', fn ($items) => $items->where('restaurant_id', $restaurantId)))
            ->with(['restaurant:id,name', 'items.restaurant'])
            ->latest('placed_at')
            ->get()
            ->flatMap(static function (Order $order) use ($restaurantId) {
                $itemsByRestaurant = $order->items
                    ->filter(fn ($item) => ! $restaurantId || (int) $item->restaurant_id === $restaurantId)
                    ->groupBy('restaurant_id');

                return $itemsByRestaurant->map(static function ($items) use ($order): array {
                    $restaurant = $items->first()->restaurant;

                    return [
                        'id' => $order->id.'-'.$restaurant->id,
                        'order_id' => $order->id,
                        'order_number' => $order->order_number,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'restaurant_id' => $restaurant->id,
                        'restaurant_name' => $restaurant->name,
                        'delivery_fee' => (float) ($order->delivery_fee ?? 0),
                        'total' => round((float) $items->sum('line_total'), 2),
                        'order_status' => $order->order_status,
                        'placed_at' => $order->placed_at?->toIso8601String(),
                        'items' => $items->map(static function ($item): array {
                            $original = (float) ($item->original_price_snapshot ?? $item->unit_price_snapshot);
                            $discountPercentage = (int) ($item->discount_percentage_snapshot ?? 0);
                            $discounted = (float) $item->unit_price_snapshot;

                            return [
                                'product_name' => $item->product_name_snapshot,
                                'original_price' => $original,
                                'discount_percentage' => $discountPercentage,
                                'discounted_price' => $discounted,
                                'quantity' => (int) $item->quantity,
                            ];
                        })->values()->all(),
                    ];
                })->values()->all();
            })->values();
    }

    private function buildRevenueOverTime(): array
    {
        $startDate = now()->subDays(29)->startOfDay();
        $endDate = now()->endOfDay();

        $data = Order::select(
            DB::raw('date(created_at) as date'),
            DB::raw('COALESCE(SUM(total), 0) as revenue')
        )
            ->where(function ($query): void {
                $this->applyAnalyticsOrderFilter($query);
            })
            ->where('created_at', '>=', $startDate)
            ->where('created_at', '<=', $endDate)
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $result = [];
        $current = $startDate->copy();
        while ($current->lte($endDate)) {
            $key = $current->format('Y-m-d');
            $result[] = [
                'date' => $key,
                'revenue' => (float) ($data->get($key)['revenue'] ?? 0),
            ];
            $current->addDay();
        }

        return $result;
    }

    private function analyticsOrders()
    {
        return Order::query()->where(function ($query): void {
            $this->applyAnalyticsOrderFilter($query);
        });
    }

    private function applyAnalyticsOrderFilter($query): void
    {
        $query
            ->where('payment_status', Order::PAYMENT_STATUS_PAID)
            ->orWhere(function ($homeProjectQuery): void {
                $homeProjectQuery
                    ->where('is_home_project', true)
                    ->whereNotNull('delivery_user_id');
            });
    }

    private function buildRestaurantGrowth(): array
    {
        $months = collect();
        for ($i = 11; $i >= 0; $i--) {
            $months->push(now()->subMonths($i)->startOfMonth()->format('Y-m'));
        }

        $growthData = Restaurant::select(
            DB::raw("DATE_FORMAT(created_at, '%Y-%m') as month"),
            DB::raw('COUNT(*) as created')
        )
            ->where('created_at', '>=', now()->subMonths(11)->startOfMonth())
            ->groupBy('month')
            ->get()
            ->keyBy('month');

        $cumulative = 0;
        $result = [];
        foreach ($months as $month) {
            $cumulative += (int) ($growthData->get($month)['created'] ?? 0);
            $result[] = [
                'date' => $month,
                'restaurants' => $cumulative,
            ];
        }

        return $result;
    }
}
