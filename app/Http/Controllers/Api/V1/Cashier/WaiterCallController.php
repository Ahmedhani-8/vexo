<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Cashier;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\WaiterCall;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class WaiterCallController extends Controller
{
    public function index(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $calls = WaiterCall::query()
            ->with('table:id,table_number,name')
            ->where('restaurant_id', $restaurant->id)
            ->where('status', WaiterCall::STATUS_PENDING)
            ->latest('called_at')
            ->get()
            ->map(static fn (WaiterCall $call): array => [
                'id' => $call->id,
                'status' => $call->status,
                'called_at' => $call->called_at,
                'table' => $call->table,
            ]);

        return ApiResponse::success($calls, 'Pending waiter calls retrieved.');
    }

    public function serve(Request $request, Restaurant $restaurant, WaiterCall $waiterCall)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);
        abort_unless($waiterCall->restaurant_id === $restaurant->id, 404);

        $waiterCall->update([
            'status' => WaiterCall::STATUS_SERVED,
            'served_at' => now(),
        ]);

        return ApiResponse::success(null, 'Waiter call marked as served.');
    }
}
