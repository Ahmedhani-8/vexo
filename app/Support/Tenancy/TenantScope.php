<?php

declare(strict_types=1);

namespace App\Support\Tenancy;

use App\Models\Restaurant;

final class TenantScope
{
    public function __construct(private readonly RestaurantContext $context)
    {
    }

    public function restaurantOrFail(): Restaurant
    {
        $restaurant = $this->context->restaurant();

        abort_if($restaurant === null, 404, 'Restaurant context not resolved.');

        return $restaurant;
    }
}
