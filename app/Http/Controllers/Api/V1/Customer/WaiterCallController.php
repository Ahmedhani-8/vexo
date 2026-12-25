<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\WaiterCall;
use App\Support\Api\ApiResponse;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Http\Request;

final class WaiterCallController extends Controller
{
    public function __construct(private readonly RestaurantContextResolver $resolver) {}

    public function store(Request $request, Restaurant $restaurant)
    {
        $validated = $request->validate([
            'table_token' => ['required', 'string'],
        ]);

        $table = $this->resolver->resolveByToken($validated['table_token']);
        abort_unless($table?->restaurant_id === $restaurant->id && $table->is_active, 404);

        $call = WaiterCall::query()
            ->where('restaurant_id', $restaurant->id)
            ->where('dining_table_id', $table->id)
            ->where('status', WaiterCall::STATUS_PENDING)
            ->latest('id')
            ->first();

        if ($call === null) {
            $call = WaiterCall::query()->create([
                'restaurant_id' => $restaurant->id,
                'dining_table_id' => $table->id,
                'status' => WaiterCall::STATUS_PENDING,
                'called_at' => now(),
            ]);
        }

        return ApiResponse::success([
            'id' => $call->id,
            'status' => $call->status,
            'called_at' => $call->called_at,
        ], 'Waiter call sent.');
    }

    public function show(Request $request, Restaurant $restaurant, WaiterCall $waiterCall)
    {
        $validated = $request->validate([
            'table_token' => ['required', 'string'],
        ]);

        $table = $this->resolver->resolveByToken($validated['table_token']);
        abort_unless(
            $waiterCall->restaurant_id === $restaurant->id
                && $table?->id === $waiterCall->dining_table_id,
            404
        );

        return ApiResponse::success([
            'id' => $waiterCall->id,
            'status' => $waiterCall->status,
            'called_at' => $waiterCall->called_at,
        ], 'Waiter call status retrieved.');
    }
}
