<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\HomeProject;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

final class DashboardController extends Controller
{
    private function resolveProject(Request $request): Restaurant
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('home-project-owner'), 403, 'Unauthorized.');

        $project = Restaurant::where('owner_user_id', $user->id)
            ->homeProjects()
            ->first();

        abort_unless($project !== null, 404, 'Home project not found.');
        abort_unless($project->is_active, 403, 'Your home project account is suspended.');

        return $project;
    }

    public function stats(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $products = Product::where('restaurant_id', $project->id);
        $totalProducts = (clone $products)->count();
        $availableProductsQuery = (clone $products)->where('is_available', true);
        if (Schema::hasColumn('products', 'stock_quantity')) {
            $availableProductsQuery->where(fn ($query) => $query->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0));
        }
        $availableProducts = $availableProductsQuery->count();
        $unavailableProducts = $totalProducts - $availableProducts;

        $orders = Order::where('restaurant_id', $project->id)->where('is_home_project', true);
        $totalOrders = (clone $orders)->count();
        $newOrders = (clone $orders)->where('order_status', Order::STATUS_PENDING)->count();
        $inProgressOrders = (clone $orders)->whereIn('order_status', [Order::STATUS_CONFIRMED, Order::STATUS_PREPARING, Order::STATUS_READY])->count();
        $completedOrders = (clone $orders)->where('order_status', Order::STATUS_COMPLETED)->count();
        $todayOrders = (clone $orders)->whereDate('placed_at', today())->count();
        $todayRevenue = (float) (clone $orders)
            ->where('order_status', Order::STATUS_COMPLETED)
            ->whereDate('placed_at', today())
            ->sum('total');
        $walletBalance = (float) (clone $orders)
            ->whereNotNull('delivery_user_id')
            ->when($project->wallet_reset_at !== null, fn ($query) => $query->where('placed_at', '>', $project->wallet_reset_at))
            ->sum('subtotal');

        $recentOrders = (clone $orders)
            ->whereNotNull('delivery_user_id')
            ->when($project->wallet_reset_at !== null, fn ($query) => $query->where('placed_at', '>', $project->wallet_reset_at))
            ->with(['items.product.images', 'deliveryZone', 'payments', 'restaurant:id,name,slug'])
            ->latest('placed_at')
            ->limit(10)
            ->get();

        return ApiResponse::success([
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'slug' => $project->slug,
                'city' => $project->city,
                'address' => $project->address,
                'phone' => $project->phone,
                'description' => $project->description,
                'logo_url' => $project->logo_url,
                'is_active' => $project->is_active,
            ],
            'stats' => [
                'total_products' => $totalProducts,
                'available_products' => $availableProducts,
                'unavailable_products' => $unavailableProducts,
                'total_orders' => $totalOrders,
                'new_orders' => $newOrders,
                'in_progress_orders' => $inProgressOrders,
                'completed_orders' => $completedOrders,
                'today_orders' => $todayOrders,
                'today_revenue' => round($todayRevenue, 2),
                'wallet_balance' => round($walletBalance, 2),
            ],
            'recent_orders' => OrderResource::collection($recentOrders)->resolve($request),
        ], 'Home project dashboard retrieved.');
    }
}
