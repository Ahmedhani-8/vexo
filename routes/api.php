<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Customer\MenuController;
use App\Http\Controllers\Api\V1\Customer\PaymentController as CustomerPaymentController;
use App\Http\Controllers\Api\V1\Customer\OrderController as CustomerOrderController;
use App\Http\Controllers\Api\V1\Cashier\OrderController as CashierOrderController;
use App\Http\Controllers\Api\V1\Restaurant\CategoryController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantDashboardController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantSettingsController;
use App\Http\Controllers\Api\V1\Restaurant\ProductController;
use App\Http\Controllers\Api\V1\Restaurant\TableController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::prefix('auth')->group(function (): void {
        Route::post('login', [AuthController::class, 'login'])->middleware(\Illuminate\Session\Middleware\StartSession::class);
        Route::middleware(['auth:sanctum', \Illuminate\Session\Middleware\StartSession::class])->group(function (): void {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
        });
    });

    Route::middleware(['auth:sanctum', \Illuminate\Session\Middleware\StartSession::class])->prefix('admin')->group(function (): void {
        Route::get('dashboard', [DashboardController::class, 'index']);
    });

    Route::prefix('public')->group(function (): void {
        Route::get('q/{token}', [MenuController::class, 'resolveTable']);
        Route::get('restaurants/{restaurant}/menu', [MenuController::class, 'show']);
        Route::get('restaurants/{restaurant}/categories', [MenuController::class, 'categories']);
        Route::get('restaurants/{restaurant}/products', [MenuController::class, 'products']);
        Route::get('restaurants/{restaurant}/products/{product}', [MenuController::class, 'product']);
        Route::post('restaurants/{restaurant}/cart/preview', [CustomerOrderController::class, 'previewCart']);
        Route::post('restaurants/{restaurant}/checkout/preview', [CustomerOrderController::class, 'previewCheckout']);
        Route::post('restaurants/{restaurant}/orders', [CustomerOrderController::class, 'store']);
        Route::get('restaurants/{restaurant}/orders/{order}', [CustomerOrderController::class, 'show']);
        Route::post('restaurants/{restaurant}/orders/{order}/payments/{provider}/initialize', [CustomerPaymentController::class, 'initialize']);
        Route::post('restaurants/{restaurant}/orders/{order}/payments/{provider}/confirm', [CustomerPaymentController::class, 'confirm']);
    });

    Route::middleware(['auth:sanctum', \Illuminate\Session\Middleware\StartSession::class, 'restaurant.context'])->scopeBindings()->group(function (): void {
        Route::apiResource('restaurants', RestaurantController::class);

        Route::get('restaurants/{restaurant}/dashboard', [RestaurantDashboardController::class, 'show']);

        Route::get('restaurants/{restaurant}/settings', [RestaurantSettingsController::class, 'show']);
        Route::put('restaurants/{restaurant}/settings', [RestaurantSettingsController::class, 'update']);

        Route::patch('restaurants/{restaurant}/categories/reorder', [CategoryController::class, 'reorder']);
        Route::apiResource('restaurants.categories', CategoryController::class)->except(['create', 'edit']);

        Route::apiResource('restaurants.products', ProductController::class)->except(['create', 'edit']);
        Route::post('restaurants/{restaurant}/products/{product}/duplicate', [ProductController::class, 'duplicate']);
        Route::post('restaurants/{restaurant}/products/{product}/images', [ProductController::class, 'storeImages']);
        Route::delete('restaurants/{restaurant}/products/{product}/images/{image}', [ProductController::class, 'destroyImage']);

        Route::apiResource('restaurants.tables', TableController::class)->except(['create', 'edit']);
        Route::post('restaurants/{restaurant}/tables/{table}/qr-code', [TableController::class, 'generateQrCode']);
        Route::patch('restaurants/{restaurant}/tables/{table}/status', [TableController::class, 'updateStatus']);
        Route::post('restaurants/{restaurant}/tables/bulk-qr', [TableController::class, 'bulkQr']);

        Route::prefix('restaurants/{restaurant}/cashier')->group(function (): void {
            Route::get('orders', [CashierOrderController::class, 'index']);
            Route::get('orders/{order}', [CashierOrderController::class, 'show']);
            Route::patch('orders/{order}/status', [CashierOrderController::class, 'updateStatus']);
        });
    });
});
