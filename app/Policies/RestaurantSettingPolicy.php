<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Restaurant;
use App\Models\User;

final class RestaurantSettingPolicy
{
    public function view(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($restaurant->id);
    }

    public function update(User $user, Restaurant $restaurant): bool
    {
        return $this->view($user, $restaurant);
    }
}
