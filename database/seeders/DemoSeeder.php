<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\Plan;
use App\Models\Product;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::updateOrCreate(
            ['email' => 'owner@tablio.test'],
            [
                'name' => 'Restaurant Owner',
                'password' => Hash::make('password'),
                'status' => 'active',
            ]
        );

        $owner->syncRoles(['restaurant-owner']);

        $restaurant = Restaurant::updateOrCreate(
            ['slug' => 'test-restaurant'],
            [
                'owner_user_id' => $owner->id,
                'name' => 'Test Restaurant',
                'phone' => '+15551234567',
                'email' => 'info@test-restaurant.com',
                'address' => '123 Main Street',
                'city' => 'New York',
                'country' => 'US',
                'currency' => 'ILS',
                'timezone' => 'America/New_York',
                'default_locale' => 'en',
                'is_active' => true,
            ]
        );

        RestaurantSetting::updateOrCreate(
            ['restaurant_id' => $restaurant->id, 'locale' => 'en'],
            [
                'currency' => 'ILS',
                'timezone' => 'America/New_York',
                'tax_rate' => 0,
                'service_charge_rate' => 0,
                'minimum_order_amount' => 0,
                'preparation_time_minutes' => 15,
                'customer_notes_enabled' => true,
                'primary_color' => '#0d9488',
                'accept_orders' => true,
                'accept_payments' => true,
            ]
        );

        $plan = Plan::where('slug', 'pro')->first();
        if ($plan) {
            Subscription::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'plan_id' => $plan->id],
                [
                    'status' => Subscription::STATUS_ACTIVE,
                    'billing_period' => Subscription::BILLING_MONTHLY,
                    'amount' => $plan->price_monthly,
                    'starts_at' => now(),
                ]
            );
        }

        $categories = [
            ['name' => 'Appetizers', 'slug' => 'appetizers', 'sort_order' => 1],
            ['name' => 'Main Course', 'slug' => 'main-course', 'sort_order' => 2],
            ['name' => 'Desserts', 'slug' => 'desserts', 'sort_order' => 3],
            ['name' => 'Drinks', 'slug' => 'drinks', 'sort_order' => 4],
        ];

        $categoryModels = [];
        foreach ($categories as $cat) {
            $categoryModels[$cat['slug']] = Category::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'slug' => $cat['slug']],
                [
                    'name' => $cat['name'],
                    'sort_order' => $cat['sort_order'],
                    'is_active' => true,
                ]
            );
        }

        $products = [
            ['category' => 'appetizers', 'name' => 'Bruschetta', 'slug' => 'bruschetta', 'price' => 8.99, 'description' => 'Toasted bread with tomatoes and basil', 'prep_time_minutes' => 10, 'is_featured' => true],
            ['category' => 'appetizers', 'name' => 'Calamari Fritti', 'slug' => 'calamari-fritti', 'price' => 12.99, 'description' => 'Crispy fried calamari with marinara sauce', 'prep_time_minutes' => 12],
            ['category' => 'appetizers', 'name' => 'Caprese Salad', 'slug' => 'caprese-salad', 'price' => 10.99, 'description' => 'Fresh mozzarella, tomatoes, and basil', 'prep_time_minutes' => 8],
            ['category' => 'main-course', 'name' => 'Margherita Pizza', 'slug' => 'margherita-pizza', 'price' => 16.99, 'description' => 'Classic tomato sauce, mozzarella, and basil', 'prep_time_minutes' => 20, 'is_featured' => true],
            ['category' => 'main-course', 'name' => 'Spaghetti Carbonara', 'slug' => 'spaghetti-carbonara', 'price' => 18.99, 'description' => 'Creamy pasta with pancetta and parmesan', 'prep_time_minutes' => 18],
            ['category' => 'main-course', 'name' => 'Grilled Salmon', 'slug' => 'grilled-salmon', 'price' => 24.99, 'description' => 'Fresh Atlantic salmon with herbs', 'prep_time_minutes' => 25, 'is_featured' => true],
            ['category' => 'main-course', 'name' => 'Chicken Parmesan', 'slug' => 'chicken-parmesan', 'price' => 19.99, 'description' => 'Breaded chicken with marinara and melted cheese', 'prep_time_minutes' => 22],
            ['category' => 'desserts', 'name' => 'Tiramisu', 'slug' => 'tiramisu', 'price' => 9.99, 'description' => 'Classic Italian coffee-flavored dessert', 'prep_time_minutes' => 5, 'is_featured' => true],
            ['category' => 'desserts', 'name' => 'Panna Cotta', 'slug' => 'panna-cotta', 'price' => 8.99, 'description' => 'Creamy vanilla custard with berry sauce', 'prep_time_minutes' => 5],
            ['category' => 'drinks', 'name' => 'Espresso', 'slug' => 'espresso', 'price' => 3.99, 'description' => 'Double shot Italian espresso', 'prep_time_minutes' => 3],
            ['category' => 'drinks', 'name' => 'Sparkling Water', 'slug' => 'sparkling-water', 'price' => 2.99, 'description' => 'San Pellegrino 500ml', 'prep_time_minutes' => 1],
            ['category' => 'drinks', 'name' => 'Red Wine', 'slug' => 'red-wine', 'price' => 12.99, 'description' => 'Glass of Chianti Classico', 'prep_time_minutes' => 2],
        ];

        foreach ($products as $p) {
            Product::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'slug' => $p['slug']],
                [
                    'category_id' => $categoryModels[$p['category']]->id,
                    'name' => $p['name'],
                    'description' => $p['description'],
                    'price' => $p['price'],
                    'prep_time_minutes' => $p['prep_time_minutes'],
                    'is_featured' => $p['is_featured'] ?? false,
                    'is_available' => true,
                ]
            );
        }

        $tables = [
            ['table_number' => 1, 'name' => 'Window Seat', 'capacity' => 2],
            ['table_number' => 2, 'name' => 'Patio Table', 'capacity' => 4],
            ['table_number' => 3, 'name' => 'Booth', 'capacity' => 6],
            ['table_number' => 4, 'name' => 'Bar Counter', 'capacity' => 1],
        ];

        foreach ($tables as $t) {
            DiningTable::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'table_number' => $t['table_number']],
                [
                    'name' => $t['name'],
                    'capacity' => $t['capacity'],
                    'status' => 'available',
                    'qr_token' => Str::random(32),
                    'is_active' => true,
                ]
            );
        }

        $this->command?->info('Demo data seeded: Test Restaurant (slug: test-restaurant)');
    }
}
