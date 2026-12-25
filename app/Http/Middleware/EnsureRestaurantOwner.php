<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\Restaurant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureRestaurantOwner
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(401, 'Unauthenticated.');
        }

        if ($user->isSuperAdmin()) {
            return $next($request);
        }

        if (! $user->hasRole(['restaurant-owner', 'cashier', 'home-project-owner'])) {
            abort(403, 'Unauthorized. Restaurant access required.');
        }

        $restaurant = $request->route('restaurant');

        if ($restaurant instanceof Restaurant) {
            $restaurantId = $restaurant->id;
        } elseif (is_string($restaurant)) {
            $resolved = Restaurant::where('slug', $restaurant)->first();
            $restaurantId = $resolved?->id;
        } else {
            $restaurantId = null;
        }

        if ($restaurantId && ! $user->canManageRestaurantById((int) $restaurantId)) {
            abort(403, 'Unauthorized. You do not have access to this restaurant.');
        }

        if ($restaurant instanceof Restaurant && ! $restaurant->is_active) {
            abort(403, 'This restaurant account has been suspended.');
        }

        return $next($request);
    }
}
