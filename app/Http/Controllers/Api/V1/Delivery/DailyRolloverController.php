<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class DailyRolloverController extends Controller
{
    public function __invoke(Request $request)
    {
        abort_unless($request->user()->hasRole('delivery'), 403);

        $orders = Order::query()
            ->with(['restaurant', 'deliveryZone'])
            ->where('order_type', Order::TYPE_DELIVERY)
            ->whereDate('placed_at', today())
            ->where('is_late_night', true)
            ->orderBy('placed_at')
            ->get();

        $lines = [['Order number', 'Restaurant', 'Customer', 'Phone', 'Zone', 'Address', 'Total', 'Status']];
        foreach ($orders as $order) {
            $lines[] = [
                $order->order_number,
                $order->restaurant?->name ?? '',
                $order->customer_name ?? '',
                $order->customer_phone,
                $order->deliveryZone?->name ?? '',
                $order->delivery_address ?? '',
                (string) $order->total,
                $order->order_status,
            ];
        }

        $csv = collect($lines)->map(fn (array $line) => collect($line)->map(fn ($value) => '"'.str_replace('"', '""', (string) $value).'"')->implode(','))->implode("\r\n");
        DB::table('delivery_daily_rollovers')->insertOrIgnore([
            'business_date' => today()->toDateString(),
            'rolled_over_at' => now(),
            'rolled_over_by' => $request->user()->id,
        ]);

        return response("\xEF\xBB\xBF".$csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="late-night-delivery-'.today()->toDateString().'.csv"',
        ]);
    }

    public function deleteArchivedOrders(Request $request)
    {
        abort_unless($request->user()->hasRole('delivery'), 403);
        if (! DB::table('delivery_daily_rollovers')->whereDate('business_date', today())->exists()) {
            return ApiResponse::error('You must roll over today before deleting orders.', 422);
        }

        $deleted = Order::query()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->where('is_late_night', true)
            ->whereNull('archived_at')
            ->whereDate('placed_at', today())
            ->update(['archived_at' => now()]);

        return ApiResponse::success(['deleted_orders' => $deleted], 'Archived orders removed from the order list.');
    }
}
