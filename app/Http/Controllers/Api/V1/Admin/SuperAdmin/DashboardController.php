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
use Illuminate\Support\Facades\DB;

final class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $totalRestaurants = Restaurant::count();
        $activeRestaurants = Restaurant::where('is_active', true)->count();
        $trialRestaurants = Subscription::where('status', Subscription::STATUS_TRIALING)->count();
        $expiredSubscriptions = Subscription::where('status', Subscription::STATUS_EXPIRED)->count();
        $monthlyRevenue = (float) Order::where('payment_status', Order::PAYMENT_STATUS_PAID)
            ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->sum('total');
        $totalUsers = User::count();
        $totalOrders = Order::count();
        $mrr = $monthlyRevenue;

        $recentRestaurants = Restaurant::with('owner')->latest()->take(5)->get();
        $recentOrders = Order::with('restaurant')->latest()->take(10)->get();

        $revenueChart = $this->buildRevenueChart();
        $restaurantGrowth = $this->buildRestaurantGrowth();

        return ApiResponse::success([
            'total_restaurants' => $totalRestaurants,
            'active_restaurants' => $activeRestaurants,
            'trial_restaurants' => $trialRestaurants,
            'expired_subscriptions' => $expiredSubscriptions,
            'monthly_revenue' => $monthlyRevenue,
            'total_users' => $totalUsers,
            'total_orders' => $totalOrders,
            'mrr' => $mrr,
            'recent_restaurants' => $recentRestaurants,
            'recent_orders' => $recentOrders,
            'restaurant_growth' => $restaurantGrowth,
            'revenue_by_day' => $revenueChart,
        ], 'Dashboard loaded.');
    }

    private function buildRevenueChart(): array
    {
        $startDate = now()->subDays(29)->startOfDay();
        $endDate = now()->endOfDay();

        $data = Order::select(
            DB::raw('date(created_at) as date'),
            DB::raw('COALESCE(SUM(total), 0) as revenue')
        )
            ->where('payment_status', 'paid')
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
