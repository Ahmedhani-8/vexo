<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Payment;
use App\Models\User;

final class PaymentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->ownedRestaurants()->exists() || $user->employeeAssignments()->exists();
    }

    public function view(User $user, Payment $payment): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($payment->restaurant_id);
    }

    public function update(User $user, Payment $payment): bool
    {
        return $user->hasRole('super-admin') || $user->canManageRestaurantById($payment->restaurant_id);
    }
}
