<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Restaurant;
use App\Models\User;

final class RestaurantPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->ownedRestaurants()->exists() || $user->employeeAssignments()->exists();
    }

    public function view(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || (int) $restaurant->owner_user_id === (int) $user->id || $user->employeeAssignments()->where('restaurant_id', $restaurant->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->hasRole('super-admin');
    }

    public function update(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || (int) $restaurant->owner_user_id === (int) $user->id;
    }

    public function delete(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin');
    }

    public function manageSettings(User $user, Restaurant $restaurant): bool
    {
        return $this->update($user, $restaurant);
    }
}
