<?php

declare(strict_types=1);

namespace Tests\Traits;

use App\Models\Category;
use App\Models\DeliveryZone;
use App\Models\DiningTable;
use App\Models\Employee;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

trait CreatesTestData
{
    protected function createSuperAdmin(): User
    {
        $user = User::create([
            'name' => 'Super Admin',
            'email' => 'admin@tablio.test',
            'password' => Hash::make('password'),
            'status' => 'active',
        ]);

        $user->assignRole('super-admin');

        return $user;
    }

    protected function createRestaurantOwner(?User $user = null): User
    {
        $user ??= User::create([
            'name' => 'Restaurant Owner',
            'email' => 'owner-'.Str::random(8).'@tablio.test',
            'password' => Hash::make('password'),
            'status' => 'active',
        ]);

        $user->assignRole('restaurant-owner');

        return $user;
    }

    protected function createHomeProjectOwner(?User $user = null): User
    {
        $user ??= User::create([
            'name' => 'Home Project Owner',
            'email' => 'home-owner-'.Str::random(8).'@tablio.test',
            'password' => Hash::make('password'),
            'status' => 'active',
        ]);

        $user->assignRole('home-project-owner');

        return $user;
    }

    protected function createDeliveryUser(array $overrides = []): User
    {
        $user = User::create(array_merge([
            'name' => 'Delivery Driver',
            'email' => 'delivery-'.Str::random(8).'@tablio.test',
            'password' => Hash::make('password'),
            'status' => 'active',
            'delivery_takeaway_enabled' => true,
            'delivery_delivery_enabled' => true,
        ], $overrides));

        $user->assignRole('delivery');

        return $user;
    }

    protected function createHomeProject(?User $owner = null, array $overrides = []): Restaurant
    {
        $owner ??= $this->createHomeProjectOwner();

        $project = $this->createRestaurant($owner, array_merge([
            'name' => 'Home Kitchen',
            'type' => Restaurant::TYPE_HOME_PROJECT,
        ], $overrides));

        $project->settings()->update([
            'accept_orders' => true,
            'enable_delivery' => true,
        ]);

        return $project->refresh();
    }

    protected function createCashier(?User $user = null, ?Restaurant $restaurant = null): User
    {
        $user ??= User::create([
            'name' => 'Cashier',
            'email' => 'cashier-'.Str::random(8).'@tablio.test',
            'password' => Hash::make('password'),
            'status' => 'active',
        ]);

        $user->assignRole('cashier');

        if ($restaurant) {
            Employee::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'role' => 'cashier',
            ]);
        }

        return $user;
    }

    protected function createReadyDeliveryOrder(Restaurant $restaurant, array $overrides = []): Order
    {
        $zone = $this->createDeliveryZone($restaurant);

        return Order::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'table_id' => null,
            'customer_name' => 'John Doe',
            'customer_phone' => '+9705991234567',
            'order_number' => 'ORD-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
            'customer_access_token_hash' => hash('sha256', $this->orderAccessToken()),
            'subtotal' => '25.98',
            'discount_total' => '0.00',
            'tax_total' => '2.60',
            'service_charge_total' => '0.00',
            'total' => '33.58',
            'delivery_fee' => '5.00',
            'payment_status' => Order::PAYMENT_STATUS_PAID,
            'order_status' => Order::STATUS_READY,
            'source' => 'web',
            'order_type' => Order::TYPE_DELIVERY,
            'delivery_status' => Order::DELIVERY_STATUS_PENDING,
            'delivery_zone_id' => $zone->id,
            'delivery_address' => '42 Delivery St',
            'delivery_landmark' => 'Near the fountain',
            'delivery_notes' => 'Ring the bell twice',
            'placed_at' => now(),
        ], $overrides));
    }

    protected function enableDelivery(Restaurant $restaurant): void
    {
        $restaurant->settings()->update([
            'enable_delivery' => true,
        ]);
    }

    protected function createRestaurant(?User $owner = null, array $overrides = []): Restaurant
    {
        $owner ??= $this->createRestaurantOwner();

        $restaurant = Restaurant::create(array_merge([
            'owner_user_id' => $owner->id,
            'name' => 'Test Restaurant',
            'slug' => 'test-restaurant-'.Str::random(6),
            'description' => 'A test restaurant',
            'email' => 'info@test.com',
            'phone' => '+1234567890',
            'address' => '123 Test St',
            'city' => 'Testville',
            'country' => 'US',
            'currency' => 'ILS',
            'timezone' => 'UTC',
            'default_locale' => 'en',
            'is_active' => true,
        ], $overrides));

        RestaurantSetting::create([
            'restaurant_id' => $restaurant->id,
            'locale' => 'en',
            'currency' => 'ILS',
            'timezone' => 'UTC',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'minimum_order_amount' => 0,
            'preparation_time_minutes' => 15,
            'customer_notes_enabled' => true,
            'primary_color' => '#0d9488',
            'accept_orders' => true,
            'accept_payments' => true,
            'enable_waiter_call' => false,
            'enable_bill_request' => false,
            'enable_takeaway' => false,
            'enable_delivery' => false,
            'enable_surprise_me' => false,
            'enable_vexo_buddy' => false,
        ]);

        return $restaurant;
    }

    protected function createCategory(Restaurant $restaurant, array $overrides = []): Category
    {
        return Category::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'name' => 'Food',
            'slug' => 'food-'.Str::random(4),
            'sort_order' => 0,
            'is_active' => true,
        ], $overrides));
    }

    protected function createProduct(Restaurant $restaurant, Category|array|null $category = null, array $overrides = []): Product
    {
        // Convenience for focused tests that only need product overrides.
        if (is_array($category)) {
            $overrides = $category;
            $category = null;
        }
        $category ??= $this->createCategory($restaurant);

        return Product::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'category_id' => $category->id,
            'name' => 'Burger',
            'slug' => 'burger-'.Str::random(4),
            'description' => 'Delicious burger',
            'price' => '12.99',
            'is_available' => true,
            'is_featured' => false,
            'prep_time_minutes' => 10,
            'position' => 0,
        ], $overrides));
    }

    protected function createDiningTable(Restaurant $restaurant, array $overrides = []): DiningTable
    {
        return DiningTable::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'table_number' => 1,
            'name' => 'Table 1',
            'capacity' => 4,
            'zone' => 'indoor',
            'status' => 'available',
            'qr_token' => Str::random(20),
            'is_active' => true,
        ], $overrides));
    }

    protected function createDeliveryZone(Restaurant $restaurant, array $overrides = []): DeliveryZone
    {
        return DeliveryZone::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'name' => 'Central District',
            'fee' => '5.00',
            'is_active' => true,
        ], $overrides));
    }

    protected function createOrder(Restaurant $restaurant, ?DiningTable $table = null, array $overrides = []): Order
    {
        $table ??= $this->createDiningTable($restaurant);

        return Order::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'table_id' => $table->id,
            'customer_name' => 'John Doe',
            'customer_phone' => '+1234567890',
            'order_number' => 'ORD-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
            'customer_access_token_hash' => hash('sha256', $this->orderAccessToken()),
            'subtotal' => '25.98',
            'discount_total' => '0.00',
            'tax_total' => '2.60',
            'service_charge_total' => '0.00',
            'total' => '28.58',
            'payment_status' => Order::PAYMENT_STATUS_PENDING,
            'order_status' => Order::STATUS_PENDING,
            'source' => 'qr',
            'placed_at' => now(),
        ], $overrides));
    }

    protected function orderAccessToken(): string
    {
        return 'test-order-access-token';
    }

    protected function createOrderItem(Restaurant $restaurant, Order $order, Product $product, array $overrides = []): OrderItem
    {
        return OrderItem::create(array_merge([
            'restaurant_id' => $restaurant->id,
            'order_id' => $order->id,
            'product_id' => $product->id,
            'product_name_snapshot' => $product->name,
            'unit_price_snapshot' => $product->price,
            'quantity' => 2,
            'line_total' => bcmul($product->price, '2', 2),
        ], $overrides));
    }

    protected function createPayment(Order $order, array $overrides = []): Payment
    {
        return Payment::create(array_merge([
            'restaurant_id' => $order->restaurant_id,
            'order_id' => $order->id,
            'provider' => 'mock',
            'provider_reference' => 'mock_'.$order->order_number,
            'amount' => $order->total,
            'currency' => 'ILS',
            'status' => Payment::STATUS_PENDING,
        ], $overrides));
    }

    protected function loginAs(User $user): void
    {
        $this->actingAs($user, 'web');
        $this->app['auth']->guard('sanctum')->setUser($user);
    }
}
