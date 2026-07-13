<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Policies\CategoryPolicy;
use App\Policies\DiningTablePolicy;
use App\Policies\ProductPolicy;
use App\Policies\RestaurantPolicy;
use App\Policies\RestaurantSettingPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;

final class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Restaurant::class => RestaurantPolicy::class,
        RestaurantSetting::class => RestaurantSettingPolicy::class,
        Category::class => CategoryPolicy::class,
        Product::class => ProductPolicy::class,
        DiningTable::class => DiningTablePolicy::class,
    ];
}
