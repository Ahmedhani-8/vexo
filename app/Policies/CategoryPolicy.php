<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Category;
use App\Models\Restaurant;
use App\Models\User;

final class CategoryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->ownedRestaurants()->exists() || $user->employeeAssignments()->exists();
    }

    public function view(User $user, Category $category): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($category->restaurant_id);
    }

    public function create(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($restaurant->id);
    }

    public function update(User $user, Category $category): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($category->restaurant_id);
    }

    public function delete(User $user, Category $category): bool
    {
        return $this->update($user, $category);
    }
}
