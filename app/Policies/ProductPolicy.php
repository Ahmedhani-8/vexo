<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Product;
use App\Models\Restaurant;
use App\Models\User;

final class ProductPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->ownedRestaurants()->exists() || $user->employeeAssignments()->exists();
    }

    public function view(User $user, Product $product): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($product->restaurant_id);
    }

    public function create(User $user, Restaurant $restaurant): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($restaurant->id);
    }

    public function update(User $user, Product $product): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($product->restaurant_id);
    }

    public function delete(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }

    public function uploadImages(User $user, Product $product): bool
    {
        return $this->update($user, $product);
    }
}
