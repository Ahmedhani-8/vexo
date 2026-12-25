<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\AnalyticsController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\AnnouncementController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\PlanController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\SettingsController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\SubscriptionController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\SupportTicketController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\UserController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Cashier\OrderController as CashierOrderController;
use App\Http\Controllers\Api\V1\Cashier\WaiterCallController as CashierWaiterCallController;
use App\Http\Controllers\Api\V1\Customer\MenuController;
use App\Http\Controllers\Api\V1\Customer\OrderController as CustomerOrderController;
use App\Http\Controllers\Api\V1\Customer\PaymentController as CustomerPaymentController;
use App\Http\Controllers\Api\V1\Customer\PaymentReceiptController;
use App\Http\Controllers\Api\V1\WebhookController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\Customer\PlatformBrandingController;
use App\Http\Controllers\Api\V1\Public\ProjectRegistrationController as PublicProjectRegistrationController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\ProjectRegistrationController as SuperAdminProjectRegistrationController;
use App\Http\Controllers\Api\V1\Public\HomeProjectFeedController as PublicHomeProjectFeedController;
use App\Http\Controllers\Api\V1\Public\RestaurantFeedController as PublicRestaurantFeedController;
use App\Http\Controllers\Api\V1\Customer\HomeProjectOrderController as CustomerHomeProjectOrderController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\HomeProjectController as SuperAdminHomeProjectController;
use App\Http\Controllers\Api\V1\Admin\SuperAdmin\HomeProjectOrderController as SuperAdminHomeProjectOrderController;
use App\Http\Controllers\Api\V1\HomeProject\DashboardController as HomeProjectDashboardController;
use App\Http\Controllers\Api\V1\HomeProject\ProductController as HomeProjectProductController;
use App\Http\Controllers\Api\V1\HomeProject\OrderController as HomeProjectOrderController;
use App\Http\Controllers\Api\V1\HomeProject\SettingsController as HomeProjectSettingsController;
use App\Http\Controllers\Api\V1\Customer\PublicDeliveryZoneController;
use App\Http\Controllers\Api\V1\Customer\PublicOfferController;
use App\Http\Controllers\Api\V1\Customer\SurpriseRecommendationController;
use App\Http\Controllers\Api\V1\Customer\WaiterCallController;
use App\Http\Controllers\Api\V1\Delivery\OrderController as DeliveryOrderController;
use App\Http\Controllers\Api\V1\Delivery\DashboardController as DeliveryDashboardController;
use App\Http\Controllers\Api\V1\Delivery\ProductController as DeliveryProductController;
use App\Http\Controllers\Api\V1\Delivery\AnnouncementController as DeliveryAnnouncementController;
use App\Http\Controllers\Api\V1\Delivery\DailyRolloverController as DeliveryDailyRolloverController;
use App\Http\Controllers\Api\V1\Customer\PublicLateNightDealController;
use App\Http\Controllers\Api\V1\Customer\PublicLateNightFeedController;
use App\Http\Controllers\Api\V1\Customer\PublicDeliverySettingsController;
use App\Http\Controllers\Api\V1\Restaurant\CategoryController;
use App\Http\Controllers\Api\V1\Restaurant\DeliveryZoneController;
use App\Http\Controllers\Api\V1\Restaurant\OwnerSupportTicketController;
use App\Http\Controllers\Api\V1\Restaurant\OfferController;
use App\Http\Controllers\Api\V1\Restaurant\LateNightDealController;
use App\Http\Controllers\Api\V1\Restaurant\ProductController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantAnnouncementController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantDashboardController;
use App\Http\Controllers\Api\V1\Restaurant\DailyRolloverController;
use App\Http\Controllers\Api\V1\Restaurant\RestaurantSettingsController;
use App\Http\Controllers\Api\V1\Restaurant\TableController;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('health', HealthController::class);
    Route::prefix('auth')->group(function (): void {
        Route::post('login', [AuthController::class, 'login'])->middleware(StartSession::class);
        Route::middleware(['auth:sanctum', StartSession::class])->group(function (): void {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
            Route::put('password', [AuthController::class, 'changePassword']);
            Route::post('avatar', [AuthController::class, 'uploadAvatar']);
            Route::delete('avatar', [AuthController::class, 'deleteAvatar']);
        });
    });

    Route::middleware(['auth:sanctum', StartSession::class, 'super.admin'])->prefix('admin')->group(function (): void {
        Route::get('dashboard', [DashboardController::class, 'index']);
    });

    Route::prefix('public')->group(function (): void {
        Route::get('restaurants', [PublicRestaurantFeedController::class, 'index']);
        Route::get('home-projects/feed', [PublicHomeProjectFeedController::class, 'feed']);
        Route::get('home-projects', [PublicHomeProjectFeedController::class, 'projects']);
        Route::get('home-projects/{slug}', [PublicHomeProjectFeedController::class, 'showProject']);
        Route::post('home-projects/orders', [CustomerHomeProjectOrderController::class, 'store'])->middleware('idempotency');
        Route::get('home-projects/orders/{orderNumber}', [CustomerHomeProjectOrderController::class, 'show']);
        Route::post('project-registrations', [PublicProjectRegistrationController::class, 'store'])->middleware('throttle:10,1');
        Route::get('platform-branding', [PlatformBrandingController::class, 'show']);
        Route::get('q/{token}', [MenuController::class, 'resolveTable']);
        Route::get('restaurants/{restaurant}/menu', [MenuController::class, 'show']);
        Route::get('restaurants/{restaurant}/categories', [MenuController::class, 'categories']);
        Route::get('restaurants/{restaurant}/products', [MenuController::class, 'products']);
        Route::get('restaurants/{restaurant}/products/{product}', [MenuController::class, 'product']);
        Route::get('restaurants/{restaurant}/offers', PublicOfferController::class);
        Route::post('restaurants/{restaurant}/surprise', SurpriseRecommendationController::class)->middleware('throttle:30,1');
        Route::get('restaurants/{restaurant}/late-night-deals', PublicLateNightDealController::class);
        Route::get('late-night-deals', PublicLateNightFeedController::class);
        Route::get('delivery-settings', PublicDeliverySettingsController::class);
        Route::post('late-night-orders', [CustomerOrderController::class, 'storeLateNight'])->middleware('idempotency');
        Route::post('restaurants/{restaurant}/cart/preview', [CustomerOrderController::class, 'previewCart']);
        Route::post('restaurants/{restaurant}/checkout/preview', [CustomerOrderController::class, 'previewCheckout']);
        Route::get('restaurants/{restaurant}/delivery-zones', [PublicDeliveryZoneController::class, 'index']);
        Route::post('restaurants/{restaurant}/orders', [CustomerOrderController::class, 'store'])->middleware('idempotency');
        Route::post('restaurants/{restaurant}/takeaway/orders', [CustomerOrderController::class, 'storeTakeaway'])->middleware('idempotency');
        Route::post('restaurants/{restaurant}/waiter-calls', [WaiterCallController::class, 'store']);
        Route::get('restaurants/{restaurant}/waiter-calls/{waiterCall}', [WaiterCallController::class, 'show']);
        Route::get('restaurants/{restaurant}/orders/{order}', [CustomerOrderController::class, 'show']);
        Route::patch('restaurants/{restaurant}/orders/{order}/customer', [CustomerOrderController::class, 'updateCustomer']);
        Route::post('restaurants/{restaurant}/orders/{order}/payments/{provider}/initialize', [CustomerPaymentController::class, 'initialize'])->middleware('idempotency');
        Route::post('restaurants/{restaurant}/orders/{order}/payments/{provider}/confirm', [CustomerPaymentController::class, 'confirm'])->middleware('idempotency');
        Route::post('restaurants/{restaurant}/orders/{order}/manual-payment', [CustomerPaymentController::class, 'submitManual'])->middleware('idempotency');
    });

    Route::post('webhooks/payments/{provider}', [WebhookController::class, 'payment'])
        ->middleware('throttle:120,1');

    Route::middleware(['auth:sanctum', StartSession::class])->get('payments/{payment}/receipt', PaymentReceiptController::class)
        ->name('payments.receipt');

    Route::middleware(['auth:sanctum', StartSession::class, 'super.admin'])->prefix('admin/super-admin')->group(function (): void {
        Route::get('dashboard', [App\Http\Controllers\Api\V1\Admin\SuperAdmin\DashboardController::class, 'index']);

        Route::get('home-projects', [SuperAdminHomeProjectController::class, 'index']);
        Route::post('home-projects', [SuperAdminHomeProjectController::class, 'store']);
        Route::get('home-projects/{id}', [SuperAdminHomeProjectController::class, 'show']);
        Route::put('home-projects/{id}', [SuperAdminHomeProjectController::class, 'update']);
        Route::post('home-projects/{id}/suspend', [SuperAdminHomeProjectController::class, 'suspend']);
        Route::post('home-projects/{id}/activate', [SuperAdminHomeProjectController::class, 'activate']);
        Route::delete('home-projects/{id}', [SuperAdminHomeProjectController::class, 'destroy']);

        Route::get('home-project-orders/stats', [SuperAdminHomeProjectOrderController::class, 'stats']);
        Route::get('home-project-orders/unread-count', [SuperAdminHomeProjectOrderController::class, 'unreadCount']);
        Route::get('home-project-orders', [SuperAdminHomeProjectOrderController::class, 'index']);
        Route::get('home-project-orders/{orderNumber}', [SuperAdminHomeProjectOrderController::class, 'show']);
        Route::post('home-project-orders/{orderNumber}/assign-delivery', [SuperAdminHomeProjectOrderController::class, 'assignDelivery']);
        Route::patch('home-project-orders/{orderNumber}/status', [SuperAdminHomeProjectOrderController::class, 'updateStatus']);
        Route::patch('home-project-orders/{orderNumber}/payment-status', [SuperAdminHomeProjectOrderController::class, 'updatePaymentStatus']);

        Route::get('project-registrations/stats', [SuperAdminProjectRegistrationController::class, 'stats']);
        Route::get('project-registrations/unread-count', [SuperAdminProjectRegistrationController::class, 'unreadCount']);
        Route::get('project-registrations', [SuperAdminProjectRegistrationController::class, 'index']);
        Route::get('project-registrations/{id}', [SuperAdminProjectRegistrationController::class, 'show']);
        Route::patch('project-registrations/{id}/status', [SuperAdminProjectRegistrationController::class, 'updateStatus']);
        Route::patch('project-registrations/{id}/notes', [SuperAdminProjectRegistrationController::class, 'updateNotes']);
        Route::post('project-registrations/{id}/link-restaurant', [SuperAdminProjectRegistrationController::class, 'linkRestaurant']);
        Route::delete('project-registrations/{id}', [SuperAdminProjectRegistrationController::class, 'destroy']);

        Route::apiResource('restaurants', App\Http\Controllers\Api\V1\Admin\SuperAdmin\RestaurantController::class)->except(['create', 'edit']);
        Route::post('restaurants/{restaurant}/suspend', [App\Http\Controllers\Api\V1\Admin\SuperAdmin\RestaurantController::class, 'suspend']);
        Route::post('restaurants/{restaurant}/activate', [App\Http\Controllers\Api\V1\Admin\SuperAdmin\RestaurantController::class, 'activate']);

        Route::apiResource('plans', PlanController::class)->except(['create', 'edit']);

        Route::apiResource('subscriptions', SubscriptionController::class)->except(['create', 'edit']);
        Route::post('subscriptions/{subscription}/activate', [SubscriptionController::class, 'activate']);
        Route::post('subscriptions/{subscription}/cancel', [SubscriptionController::class, 'cancel']);

        Route::get('users', [UserController::class, 'index']);
        Route::post('users', [UserController::class, 'store']);
        Route::get('users/{user}', [UserController::class, 'show']);
        Route::put('users/{user}', [UserController::class, 'update']);
        Route::delete('users/{user}', [UserController::class, 'destroy']);
        Route::post('users/{user}/assign-role', [UserController::class, 'assignRole']);

        Route::get('analytics', [AnalyticsController::class, 'index']);
        Route::get('analytics/late-night', [AnalyticsController::class, 'lateNight']);
        Route::get('analytics/late-night/export', [AnalyticsController::class, 'exportLateNight']);
        Route::delete('analytics/late-night/orders', [AnalyticsController::class, 'deleteLateNight']);
        Route::get('delivery-wallets', [App\Http\Controllers\Api\V1\Admin\SuperAdmin\DeliveryWalletController::class, 'index']);
        Route::post('delivery-wallets/{restaurant:id}/reset', [App\Http\Controllers\Api\V1\Admin\SuperAdmin\DeliveryWalletController::class, 'reset']);

        Route::get('support-tickets/unread-count', [SupportTicketController::class, 'unreadCount']);
        Route::apiResource('support-tickets', SupportTicketController::class)->except(['create', 'edit']);
        Route::post('support-tickets/{supportTicket}/resolve', [SupportTicketController::class, 'resolve']);
        Route::post('support-tickets/{supportTicket}/close', [SupportTicketController::class, 'close']);
        Route::post('support-tickets/{supportTicket}/reopen', [SupportTicketController::class, 'reopen']);
        Route::post('support-tickets/{supportTicket}/reply', [SupportTicketController::class, 'reply']);
        Route::post('support-tickets/{supportTicket}/assign', [SupportTicketController::class, 'assign']);
        Route::post('support-tickets/{supportTicket}/change-priority', [SupportTicketController::class, 'changePriority']);

        Route::apiResource('announcements', AnnouncementController::class)->except(['create', 'edit']);
        Route::post('announcements/{announcement}/toggle-active', [AnnouncementController::class, 'toggleActive']);
        Route::post('announcements/{announcement}/toggle-pinned', [AnnouncementController::class, 'togglePinned']);
        Route::post('announcements/{announcement}/mark-read', [AnnouncementController::class, 'markRead']);

        Route::get('settings', [SettingsController::class, 'index']);
        Route::put('settings', [SettingsController::class, 'update']);
        Route::post('settings/logo', [SettingsController::class, 'uploadLogo']);
        Route::delete('settings/logo', [SettingsController::class, 'destroyLogo']);
    });

    Route::middleware(['auth:sanctum', StartSession::class])->prefix('delivery')->group(function (): void {
        Route::get('settings', [\App\Http\Controllers\Api\V1\Delivery\SettingsController::class, 'show']);
        Route::patch('settings', [\App\Http\Controllers\Api\V1\Delivery\SettingsController::class, 'update']);
        Route::post('zones', [\App\Http\Controllers\Api\V1\Delivery\SettingsController::class, 'storeZone']);
        Route::patch('zones/{deliveryZone}', [\App\Http\Controllers\Api\V1\Delivery\SettingsController::class, 'updateZone']);
        Route::delete('zones/{deliveryZone}', [\App\Http\Controllers\Api\V1\Delivery\SettingsController::class, 'destroyZone']);
        Route::get('dashboard', DeliveryDashboardController::class);
        Route::get('daily-rollover', DeliveryDailyRolloverController::class);
        Route::delete('daily-rollover/orders', [DeliveryDailyRolloverController::class, 'deleteArchivedOrders']);
        Route::get('products', DeliveryProductController::class);
        Route::get('announcements', [DeliveryAnnouncementController::class, 'index']);
        Route::post('announcements/{announcement}/mark-read', [DeliveryAnnouncementController::class, 'markRead']);
        Route::get('orders', [DeliveryOrderController::class, 'index']);
        Route::get('orders/{order}', [DeliveryOrderController::class, 'show']);
        Route::patch('orders/{order}/status', [DeliveryOrderController::class, 'status']);
        Route::post('orders/{order}/confirm-payment', [DeliveryOrderController::class, 'confirmPayment']);
    });

    Route::middleware(['auth:sanctum', StartSession::class])->prefix('driver')->group(function (): void {
        Route::post('orders/{order}/request', [DeliveryOrderController::class, 'requestOrder']);
        Route::post('orders/{order}/cancel-request', [DeliveryOrderController::class, 'cancelRequest']);
        Route::patch('orders/{order}/delivery-status', [DeliveryOrderController::class, 'status']);
    });

    Route::middleware(['auth:sanctum', StartSession::class])->prefix('home-project')->group(function (): void {
        Route::get('dashboard/stats', [HomeProjectDashboardController::class, 'stats']);
        Route::get('products', [HomeProjectProductController::class, 'index']);
        Route::post('products', [HomeProjectProductController::class, 'store']);
        Route::get('products/{id}', [HomeProjectProductController::class, 'show']);
        Route::put('products/{id}', [HomeProjectProductController::class, 'update']);
        Route::post('products/{id}/toggle-availability', [HomeProjectProductController::class, 'toggleAvailability']);
        Route::delete('products/{id}', [HomeProjectProductController::class, 'destroy']);
        Route::get('orders/unread-count', [HomeProjectOrderController::class, 'unreadCount']);
        Route::get('orders', [HomeProjectOrderController::class, 'index']);
        Route::get('orders/{orderNumber}', [HomeProjectOrderController::class, 'show']);
        Route::patch('orders/{orderNumber}/status', [HomeProjectOrderController::class, 'updateStatus']);
        Route::get('settings', [HomeProjectSettingsController::class, 'show']);
        Route::put('settings', [HomeProjectSettingsController::class, 'update']);
    });

    Route::middleware(['auth:sanctum', StartSession::class, 'restaurant.context', 'restaurant.owner', 'maintenance'])->scopeBindings()->group(function (): void {
        Route::apiResource('restaurants', RestaurantController::class);

        Route::get('restaurants/{restaurant}/dashboard', [RestaurantDashboardController::class, 'show']);
        Route::get('restaurants/{restaurant}/daily-rollover', [DailyRolloverController::class, 'export']);
        Route::post('restaurants/{restaurant}/daily-rollover', [DailyRolloverController::class, 'export']);
        Route::delete('restaurants/{restaurant}/daily-rollover/orders', [DailyRolloverController::class, 'deleteArchivedOrders']);

        Route::get('restaurants/{restaurant}/settings', [RestaurantSettingsController::class, 'show']);
        Route::put('restaurants/{restaurant}/settings', [RestaurantSettingsController::class, 'update']);

        Route::apiResource('restaurants.delivery-zones', DeliveryZoneController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::patch('restaurants/{restaurant}/categories/reorder', [CategoryController::class, 'reorder']);
        Route::apiResource('restaurants.categories', CategoryController::class)->except(['create', 'edit']);

        Route::apiResource('restaurants.products', ProductController::class)->except(['create', 'edit']);
        Route::apiResource('restaurants.offers', OfferController::class)->only(['index','store','update','destroy']);
        Route::get('restaurants/{restaurant}/late-night-deals', [LateNightDealController::class, 'index']);
        Route::get('restaurants/{restaurant}/late-night-deals/orders', [LateNightDealController::class, 'orders']);
        Route::get('restaurants/{restaurant}/late-night-deals/orders/export', [LateNightDealController::class, 'exportOrders']);
        Route::put('restaurants/{restaurant}/late-night-deals/settings', [LateNightDealController::class, 'settings']);
        Route::apiResource('restaurants.late-night-deals', LateNightDealController::class)->only(['store','update','destroy']);
        Route::post('restaurants/{restaurant}/products/{product}/duplicate', [ProductController::class, 'duplicate']);
        Route::post('restaurants/{restaurant}/products/{product}/images', [ProductController::class, 'storeImages']);
        Route::delete('restaurants/{restaurant}/products/{product}/images/{image}', [ProductController::class, 'destroyImage']);

        Route::apiResource('restaurants.tables', TableController::class)->except(['create', 'edit']);
        Route::post('restaurants/{restaurant}/tables/{table}/qr-code', [TableController::class, 'generateQrCode']);
        Route::patch('restaurants/{restaurant}/tables/{table}/status', [TableController::class, 'updateStatus']);
        Route::post('restaurants/{restaurant}/tables/bulk-qr', [TableController::class, 'bulkQr']);

        Route::get('announcements', [RestaurantAnnouncementController::class, 'index']);
        Route::get('announcements/unread-count', [RestaurantAnnouncementController::class, 'unreadCount']);
        Route::get('announcements/{announcement}', [RestaurantAnnouncementController::class, 'show']);
        Route::post('announcements/{announcement}/mark-read', [RestaurantAnnouncementController::class, 'markRead']);

        Route::prefix('restaurants/{restaurant}/cashier')->group(function (): void {
            Route::get('orders', [CashierOrderController::class, 'index']);
            Route::get('orders/status-counts', [CashierOrderController::class, 'statusCounts']);
            Route::get('orders/{order}', [CashierOrderController::class, 'show']);
            Route::patch('orders/{order}/status', [CashierOrderController::class, 'updateStatus']);
            Route::get('waiter-calls', [CashierWaiterCallController::class, 'index']);
            Route::patch('waiter-calls/{waiterCall}/serve', [CashierWaiterCallController::class, 'serve']);
        });

        Route::prefix('restaurants/{restaurant}/support')->group(function (): void {
            Route::get('/', [OwnerSupportTicketController::class, 'index']);
            Route::post('/', [OwnerSupportTicketController::class, 'store']);
            Route::get('unread-count', [OwnerSupportTicketController::class, 'unreadCount']);
            Route::get('{id}', [OwnerSupportTicketController::class, 'show']);
            Route::post('{id}/reply', [OwnerSupportTicketController::class, 'reply']);
            Route::post('{id}/close', [OwnerSupportTicketController::class, 'close']);
        });
    });
});
