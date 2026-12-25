<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'name' => 'Starter',
                'slug' => 'starter',
                'description' => 'Perfect for small restaurants just getting started.',
                'price_monthly' => 29.00,
                'price_yearly' => 290.00,
                'max_tables' => 10,
                'max_products' => 50,
                'max_employees' => 5,
                'max_storage_mb' => 1000,
                'features' => ['basic_menu', 'table_qr_codes', 'order_management'],
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'Pro',
                'slug' => 'pro',
                'description' => 'For growing restaurants with more staff and menu items.',
                'price_monthly' => 79.00,
                'price_yearly' => 790.00,
                'max_tables' => 50,
                'max_products' => 200,
                'max_employees' => 20,
                'max_storage_mb' => 5000,
                'features' => ['basic_menu', 'table_qr_codes', 'order_management', 'analytics', 'priority_support'],
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'Business',
                'slug' => 'business',
                'description' => 'For established restaurants with unlimited needs.',
                'price_monthly' => 149.00,
                'price_yearly' => 1490.00,
                'max_tables' => -1,
                'max_products' => -1,
                'max_employees' => -1,
                'max_storage_mb' => 50000,
                'features' => ['basic_menu', 'table_qr_codes', 'order_management', 'analytics', 'priority_support', 'multi_branch', 'custom_branding'],
                'is_active' => true,
                'sort_order' => 3,
            ],
            [
                'name' => 'Enterprise',
                'slug' => 'enterprise',
                'description' => 'Custom solutions for large chains and enterprises.',
                'price_monthly' => 299.00,
                'price_yearly' => 2990.00,
                'max_tables' => -1,
                'max_products' => -1,
                'max_employees' => -1,
                'max_storage_mb' => -1,
                'features' => ['basic_menu', 'table_qr_codes', 'order_management', 'analytics', 'priority_support', 'multi_branch', 'custom_branding', 'api_access', 'dedicated_support'],
                'is_active' => true,
                'sort_order' => 4,
            ],
        ];

        foreach ($plans as $plan) {
            Plan::updateOrCreate(
                ['slug' => $plan['slug']],
                $plan
            );
        }
    }
}
