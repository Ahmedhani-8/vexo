<?php

declare(strict_types=1);

namespace App\Support\Tenancy;

use App\Models\DiningTable;
use App\Models\Restaurant;
use Illuminate\Contracts\Auth\Authenticatable;

final class RestaurantContextResolver
{
    public function resolveByToken(string $token): ?DiningTable
    {
        return DiningTable::query()
            ->with('restaurant')
            ->where('qr_token', $token)
            ->first();
    }

    public function resolveRestaurantBySlug(string $slug): ?Restaurant
    {
        return Restaurant::query()
            ->where('slug', $slug)
            ->first();
    }

    public function resolveRestaurantForUser(Authenticatable $user): ?Restaurant
    {
        $restaurant = Restaurant::query()
            ->where('owner_user_id', $user->getAuthIdentifier())
            ->first();

        if ($restaurant !== null) {
            return $restaurant;
        }

        return Restaurant::query()
            ->whereHas('employees', function ($query) use ($user): void {
                $query->where('user_id', $user->getAuthIdentifier());
            })
            ->first();
    }
}
