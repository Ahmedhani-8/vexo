<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\LateNightDealRequest;
use App\Http\Requests\Api\V1\Restaurant\LateNightSettingsRequest;
use App\Http\Resources\Api\V1\Restaurant\LateNightDealResource;
use App\Models\LateNightDeal;
use App\Models\Order;
use App\Models\Restaurant;
use App\Services\Restaurants\LateNightDealService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class LateNightDealController extends Controller
{
    public function __construct(private readonly LateNightDealService $deals) {}
    public function index(Restaurant $restaurant) { return ApiResponse::success(['settings' => $restaurant->load('settings')->settings, 'deals' => LateNightDealResource::collection($this->deals->list($restaurant))->resolve(request())]); }
    public function settings(LateNightSettingsRequest $request, Restaurant $restaurant) { return ApiResponse::success($this->deals->settings($restaurant, $request->validated())->settings, 'Late Night settings updated.'); }
    public function store(LateNightDealRequest $request, Restaurant $restaurant) { return ApiResponse::success(LateNightDealResource::make($this->deals->save($restaurant, $request->validated()))->resolve($request), 'Late Night deal created.', 201); }
    public function update(LateNightDealRequest $request, Restaurant $restaurant, LateNightDeal $lateNightDeal) { return ApiResponse::success(LateNightDealResource::make($this->deals->save($restaurant, $request->validated(), $lateNightDeal))->resolve($request)); }
    public function destroy(Restaurant $restaurant, LateNightDeal $lateNightDeal) { $this->deals->delete($restaurant, $lateNightDeal); return ApiResponse::success(null, 'Late Night deal deleted.'); }

    public function orders(Request $request, Restaurant $restaurant): JsonResponse
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $orders = $this->lateNightOrders($restaurant);

        return ApiResponse::success([
            'orders' => $orders->values(),
            'total_orders' => $orders->count(),
            'total_revenue' => round((float) $orders->sum('total'), 2),
        ], 'Restaurant late-night orders loaded.');
    }

    public function exportOrders(Request $request, Restaurant $restaurant): StreamedResponse
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $orders = $this->lateNightOrders($restaurant);
        $dateKey = now()->toDateString();
        DB::table('restaurant_daily_rollovers')->insertOrIgnore([
            'restaurant_id' => $restaurant->id,
            'business_date' => $dateKey,
            'rolled_over_at' => now(),
            'rolled_over_by' => $request->user()->id,
        ]);

        return response()->streamDownload(function () use ($orders): void {
            $handle = fopen('php://output', 'wb');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Order number', 'Product', 'Customer name', 'Customer phone', 'Original price', 'Discount %', 'Discounted price', 'Quantity', 'Order total', 'Placed at']);
            foreach ($orders as $order) {
                foreach ($order['items'] as $item) {
                    fputcsv($handle, [
                        $order['order_number'],
                        $item['product_name'],
                        $order['customer_name'],
                        $order['customer_phone'],
                        $item['original_price'],
                        $item['discount_percentage'],
                        $item['discounted_price'],
                        $item['quantity'],
                        $order['total'],
                        $order['placed_at'],
                    ]);
                }
            }
            fclose($handle);
        }, "late-night-restaurant-{$dateKey}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function lateNightOrders(Restaurant $restaurant)
    {
        return Order::query()
            ->where('is_late_night', true)
            ->where(function ($query) use ($restaurant): void {
                $query->where('restaurant_id', $restaurant->id)
                    ->orWhereHas('items', fn ($items) => $items->where('restaurant_id', $restaurant->id));
            })
            ->whereHas('items', fn ($query) => $query->where('restaurant_id', $restaurant->id))
            ->with('items')
            ->latest('placed_at')
            ->get()
            ->map(static function ($order) use ($restaurant): array {
                $items = $order->items->where('restaurant_id', $restaurant->id);

                return [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'customer_name' => $order->customer_name,
                    'customer_phone' => $order->customer_phone,
                    'total' => round((float) $items->sum('line_total'), 2),
                    'order_status' => $order->order_status,
                    'placed_at' => $order->placed_at?->toIso8601String(),
                    'items' => $items->map(static function ($item): array {
                        return [
                            'product_name' => $item->product_name_snapshot,
                            'original_price' => (float) ($item->original_price_snapshot ?? $item->unit_price_snapshot),
                            'discount_percentage' => (int) ($item->discount_percentage_snapshot ?? 0),
                            'discounted_price' => (float) $item->unit_price_snapshot,
                            'quantity' => (int) $item->quantity,
                        ];
                    })->values()->all(),
                ];
            });
    }
}
