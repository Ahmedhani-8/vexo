<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Admin\SuperAdmin\SubscriptionResource;
use App\Models\Subscription;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SubscriptionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Subscription::with(['restaurant', 'plan']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('restaurant_id')) {
            $query->where('restaurant_id', $request->input('restaurant_id'));
        }

        if ($request->filled('plan_id')) {
            $query->where('plan_id', $request->input('plan_id'));
        }

        $subscriptions = $query->latest()->paginate($request->integer('per_page', 15));

        $items = SubscriptionResource::collection($subscriptions->items())->resolve();

        return ApiResponse::paginate(
            $items,
            $subscriptions,
            'Subscriptions retrieved.'
        );
    }

    public function show(Subscription $subscription): JsonResponse
    {
        $subscription->load(['restaurant', 'plan']);

        return ApiResponse::success(SubscriptionResource::make($subscription)->resolve(), 'Subscription retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_id' => 'required|exists:restaurants,id',
            'plan_id' => 'required|exists:plans,id',
            'status' => 'required|in:active,trialing,past_due,cancelled,expired',
            'trial_ends_at' => 'nullable|date',
            'starts_at' => 'required|date',
            'ends_at' => 'nullable|date',
            'billing_period' => 'required|in:monthly,yearly',
            'amount' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $subscription = Subscription::create($validated);

        return ApiResponse::success(
            SubscriptionResource::make($subscription->load(['restaurant', 'plan']))->resolve(),
            'Subscription created.',
            201
        );
    }

    public function update(Request $request, Subscription $subscription): JsonResponse
    {
        $validated = $request->validate([
            'plan_id' => 'sometimes|exists:plans,id',
            'status' => 'sometimes|in:active,trialing,past_due,cancelled,expired',
            'trial_ends_at' => 'nullable|date',
            'starts_at' => 'sometimes|date',
            'ends_at' => 'nullable|date',
            'billing_period' => 'sometimes|in:monthly,yearly',
            'amount' => 'sometimes|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $subscription->update($validated);

        return ApiResponse::success(
            SubscriptionResource::make($subscription->fresh(['restaurant', 'plan']))->resolve(),
            'Subscription updated.'
        );
    }

    public function destroy(Subscription $subscription): JsonResponse
    {
        $subscription->delete();

        return ApiResponse::success(null, 'Subscription deleted.');
    }

    public function activate(Subscription $subscription): JsonResponse
    {
        $subscription->update([
            'status' => Subscription::STATUS_ACTIVE,
            'canceled_at' => null,
        ]);

        return ApiResponse::success(
            SubscriptionResource::make($subscription->fresh(['restaurant', 'plan']))->resolve(),
            'Subscription activated.'
        );
    }

    public function cancel(Subscription $subscription): JsonResponse
    {
        $subscription->update([
            'status' => Subscription::STATUS_CANCELLED,
            'canceled_at' => now(),
        ]);

        return ApiResponse::success(
            SubscriptionResource::make($subscription->fresh(['restaurant', 'plan']))->resolve(),
            'Subscription cancelled.'
        );
    }
}
