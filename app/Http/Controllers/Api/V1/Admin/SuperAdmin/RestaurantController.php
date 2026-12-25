<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class RestaurantController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Restaurant::with('owner');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('is_active', $request->input('status') === 'active');
        }

        if ($request->filled('plan_id')) {
            $query->whereHas('subscriptions', function ($q) use ($request): void {
                $q->where('plan_id', $request->input('plan_id'))
                    ->where('status', Subscription::STATUS_ACTIVE);
            });
        }

        $restaurants = $query->latest()->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $restaurants->items(),
            $restaurants,
            'Restaurants retrieved.'
        );
    }

    public function show(int $restaurant): JsonResponse
    {
        $restaurant = Restaurant::with([
            'owner',
            'subscriptions.plan',
            'tables',
            'products.category',
            'employees.user',
            'categories',
        ])->withCount(['tables', 'products', 'orders', 'employees'])
            ->with(['orders' => function ($q): void {
                $q->latest()->limit(10);
            }])
            ->with(['activityLogs' => function ($q): void {
                $q->latest()->limit(20);
            }])
            ->findOrFail($restaurant);

        return ApiResponse::success($restaurant, 'Restaurant retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:restaurants,slug',
            'description' => 'nullable|string',
            'email' => 'nullable|email',
            'phone' => 'nullable|string',
            'address' => 'nullable|string',
            'city' => 'nullable|string',
            'country' => 'nullable|string',
            'owner_name' => 'required|string|max:255',
            'owner_email' => 'required|email|unique:users,email',
            'owner_password' => 'required|string|min:6',
            'plan_id' => 'nullable|exists:plans,id',
        ]);

        $restaurant = DB::transaction(function () use ($validated) {
            $owner = User::create([
                'name' => $validated['owner_name'],
                'email' => $validated['owner_email'],
                'password' => Hash::make($validated['owner_password']),
                'status' => 'active',
            ]);

            $owner->assignRole('restaurant-owner');

            $restaurant = Restaurant::create([
                'owner_user_id' => $owner->id,
                'name' => $validated['name'],
                'slug' => $validated['slug'],
                'description' => $validated['description'] ?? null,
                'email' => $validated['email'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'address' => $validated['address'] ?? null,
                'city' => $validated['city'] ?? null,
                'country' => $validated['country'] ?? null,
                'currency' => 'ILS',
                'timezone' => 'Asia/Gaza',
                'default_locale' => 'en',
                'is_active' => true,
            ]);

            $restaurant->settings()->create([
                'locale' => 'en',
                'currency' => 'ILS',
                'timezone' => 'Asia/Gaza',
                'tax_rate' => 0,
                'service_charge_rate' => 0,
                'minimum_order_amount' => 0,
                'preparation_time_minutes' => 15,
                'customer_notes_enabled' => true,
                'primary_color' => '#FF9408',
                'accept_orders' => true,
                'accept_payments' => true,
            ]);

            if (! empty($validated['plan_id'])) {
                $plan = Plan::find($validated['plan_id']);
                if ($plan) {
                    Subscription::create([
                        'restaurant_id' => $restaurant->id,
                        'plan_id' => $plan->id,
                        'status' => Subscription::STATUS_ACTIVE,
                        'billing_period' => Subscription::BILLING_MONTHLY,
                        'amount' => $plan->price_monthly,
                        'currency' => 'ILS',
                        'starts_at' => now(),
                    ]);
                }
            }

            return $restaurant;
        });

        return ApiResponse::success(
            $restaurant->load('owner'),
            'Restaurant and owner created.',
            201
        );
    }

    public function update(Request $request, int $restaurant): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($restaurant);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|unique:restaurants,slug,'.$restaurant->id,
            'description' => 'nullable|string',
            'email' => 'nullable|email',
            'phone' => 'nullable|string',
            'address' => 'nullable|string',
            'city' => 'nullable|string',
            'country' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $restaurant->update($validated);

        return ApiResponse::success($restaurant->fresh(['owner']), 'Restaurant updated.');
    }

    public function destroy(int $restaurant): JsonResponse
    {
        $restaurant = Restaurant::with('owner')->findOrFail($restaurant);

        DB::transaction(function () use ($restaurant): void {
            $owner = $restaurant->owner;

            $restaurant->delete();

            if ($owner && ! $owner->isSuperAdmin()) {
                $hasOtherActiveRestaurants = $owner->ownedRestaurants()
                    ->where('id', '!=', $restaurant->id)
                    ->whereNull('deleted_at')
                    ->exists();

                if (! $hasOtherActiveRestaurants) {
                    $owner->tokens()->delete();
                    $owner->update(['status' => 'deleted']);
                    $owner->delete();
                }
            }
        });

        return ApiResponse::success(null, 'Restaurant deleted.');
    }

    public function suspend(int $restaurant): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($restaurant);
        $restaurant->update(['is_active' => false]);

        return ApiResponse::success($restaurant, 'Restaurant suspended.');
    }

    public function activate(int $restaurant): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($restaurant);
        $restaurant->update(['is_active' => true]);

        return ApiResponse::success($restaurant, 'Restaurant activated.');
    }
}
