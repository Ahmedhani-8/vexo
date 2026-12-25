<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PlanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $plans = Plan::query()->orderBy('sort_order')->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $plans->items(),
            $plans,
            'Plans retrieved.'
        );
    }

    public function show(Plan $plan): JsonResponse
    {
        return ApiResponse::success($plan, 'Plan retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:plans,slug',
            'description' => 'nullable|string',
            'price_monthly' => 'required|numeric|min:0',
            'price_yearly' => 'required|numeric|min:0',
            'max_tables' => 'required|integer|min:-1',
            'max_products' => 'required|integer|min:-1',
            'max_employees' => 'required|integer|min:-1',
            'max_storage_mb' => 'required|integer|min:-1',
            'features' => 'nullable|array',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer',
        ]);

        $plan = Plan::create($validated);

        return ApiResponse::success($plan, 'Plan created.', 201);
    }

    public function update(Request $request, Plan $plan): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|unique:plans,slug,'.$plan->id,
            'description' => 'nullable|string',
            'price_monthly' => 'sometimes|numeric|min:0',
            'price_yearly' => 'sometimes|numeric|min:0',
            'max_tables' => 'sometimes|integer|min:-1',
            'max_products' => 'sometimes|integer|min:-1',
            'max_employees' => 'sometimes|integer|min:-1',
            'max_storage_mb' => 'sometimes|integer|min:-1',
            'features' => 'nullable|array',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer',
        ]);

        $plan->update($validated);

        return ApiResponse::success($plan, 'Plan updated.');
    }

    public function destroy(Plan $plan): JsonResponse
    {
        if ($plan->subscriptions()->exists()) {
            return ApiResponse::error('Cannot delete a plan with active subscriptions.', 422);
        }

        $plan->delete();

        return ApiResponse::success(null, 'Plan deleted.');
    }
}
