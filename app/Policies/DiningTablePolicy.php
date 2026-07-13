<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\DiningTable;
use App\Models\Restaurant;
use App\Models\User;

final class DiningTablePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->ownedRestaurants()->exists() || $user->employeeAssignments()->exists();
    }

    public function view(User $user, DiningTable $table): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($table->restaurant_id);
    }

    public function create(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($restaurant->id);
    }

    public function update(User $user, DiningTable $table): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($table->restaurant_id);
    }

    public function delete(User $user, DiningTable $table): bool
    {
        return $this->update($user, $table);
    }

    public function generateQrCode(User $user, DiningTable $table): bool
    {
        return $this->update($user, $table);
    }
}
