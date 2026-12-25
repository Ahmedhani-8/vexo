<?php

declare(strict_types=1);

$base = 'http://127.0.0.1:8000/api/v1';
$pass = 0;
$fail = 0;
$errors = [];

function req(string $method, string $url, ?array $data = null, ?array $cookies = null): array
{
    $ch = curl_init();
    $headers = ['Accept: application/json', 'X-Requested-With: XMLHttpRequest'];
    if ($cookies) {
        $cookieStr = '';
        foreach ($cookies as $k => $v) {
            $cookieStr .= "$k=$v; ";
        }
        $headers[] = 'Cookie: '.rtrim($cookieStr, '; ');
    }
    curl_setopt_array($ch, [
        CURLOPT_URL => $url, CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 30, CURLOPT_HEADER => true,
    ]);
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($data !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            $headers[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        }
    } elseif ($method === 'PUT') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
        if ($data !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            $headers[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        }
    } elseif ($method === 'PATCH') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PATCH');
        if ($data !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            $headers[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        }
    } elseif ($method === 'DELETE') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
    }

    $response = curl_exec($ch);
    $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    $headersRaw = substr($response, 0, $headerSize);
    $body = substr($response, $headerSize);
    preg_match('/HTTP\/[\d.]+ (\d+)/', $headersRaw, $m);
    $status = (int) ($m[1] ?? 0);
    $cookies_out = [];
    preg_match_all('/Set-Cookie: ([^=]+)=([^;]+)/', $headersRaw, $cm);
    for ($i = 0; $i < count($cm[1]); $i++) {
        $cookies_out[trim($cm[1][$i])] = trim($cm[2][$i]);
    }
    curl_close($ch);

    return ['status' => $status, 'data' => json_decode($body, true), 'cookies' => $cookies_out, 'raw' => $body];
}

function csrfLogin(string $email, string $password): array
{
    global $base;
    $csrf = req('GET', 'http://127.0.0.1:8000/sanctum/csrf-cookie');
    $cookies = ['XSRF-TOKEN' => $csrf['cookies']['XSRF-TOKEN'] ?? ''];
    $login = req('POST', "$base/auth/login", ['email' => $email, 'password' => $password], $cookies);

    return array_merge($cookies, $login['cookies']);
}

function test(string $label, bool $condition, string $detail = '')
{
    global $pass, $fail, $errors;
    if ($condition) {
        echo "  PASS  $label\n";
        $pass++;
    } else {
        echo "  FAIL  $label".($detail ? " — $detail" : '')."\n";
        $fail++;
        $errors[] = "$label: $detail";
    }
}

function section(string $name)
{
    echo "\n--- $name ---\n";
}

// ============================================
// CUSTOMER APP API TESTS
// ============================================
echo "========================================\n";
echo "  CUSTOMER APP API TESTS\n";
echo "========================================\n";

section('QR RESOLUTION');
$qr = req('GET', "$base/public/q/INVALID_TOKEN");
test('invalid token returns 404', $qr['status'] === 404);

// Get a valid token from the DB
$validTokenRow = null;
$publicSlug = 'test-restaurant';
$tmp = req('GET', "$base/public/restaurants/$publicSlug/menu");
if ($tmp['status'] === 200) {
    // We need a real QR token. Let's try to get one from the menu endpoint
    // Actually, let's just check the public menu works
}

section('PUBLIC MENU');
$menu = req('GET', "$base/public/restaurants/$publicSlug/menu");
test('menu returns 200', $menu['status'] === 200);
test('menu has data', isset($menu['data']['data']));
test('menu has restaurant', array_key_exists('restaurant', $menu['data']['data'] ?? $menu['data'] ?? []));
$menuData = $menu['data']['data'] ?? $menu['data'] ?? [];
test('menu has categories', isset($menuData['categories']));
test('menu has products', isset($menuData['products']));

$categories = $menuData['categories'] ?? [];
$products = $menuData['products'] ?? [];
test('categories is array', is_array($categories));
test('products is array', is_array($products));

section('PUBLIC CATEGORIES');
$cats = req('GET', "$base/public/restaurants/$publicSlug/categories");
test('categories endpoint returns 200', $cats['status'] === 200);

section('PUBLIC PRODUCTS');
$prods = req('GET', "$base/public/restaurants/$publicSlug/products");
test('products endpoint returns 200', $prods['status'] === 200);
$prodData = $prods['data']['data'] ?? $prods['data'] ?? [];
test('products has data array', is_array($prodData));

$firstProduct = null;
if (count($prodData) > 0) {
    $firstProduct = $prodData[0];
}

if ($firstProduct) {
    section('PUBLIC SINGLE PRODUCT');
    $slug = $firstProduct['slug'] ?? $firstProduct['id'] ?? null;
    if ($slug) {
        $single = req('GET', "$base/public/restaurants/$publicSlug/products/$slug");
        test('single product returns 200', $single['status'] === 200);
    }
}

section('CART PREVIEW (no items)');
$cartPreview = req('POST', "$base/public/restaurants/$publicSlug/cart/preview", [
    'items' => [],
    'table_token' => 'test',
]);
test('empty cart preview returns error or 200', in_array($cartPreview['status'], [200, 422]));

section('CHECKOUT PREVIEW (no items)');
$checkoutPreview = req('POST', "$base/public/restaurants/$publicSlug/checkout/preview", [
    'items' => [],
    'table_token' => 'test',
    'customer_name' => 'Test',
    'customer_phone' => '+1234567890',
]);
test('empty checkout preview returns 422', $checkoutPreview['status'] === 422);

section('ORDER CREATION (valid)');
// Get a valid table token first
$tblResult = req('GET', "$base/public/restaurants/$publicSlug/menu");
$testTableToken = null;
// Use the menu to find available products, then try order
if ($firstProduct) {
    $orderResult = req('POST', "$base/public/restaurants/$publicSlug/orders", [
        'items' => [['product_id' => $firstProduct['id'], 'quantity' => 1]],
        'table_token' => 'test-table-token',
        'customer_name' => 'E2E Test Customer',
        'customer_phone' => '+1234567890',
        'notes' => 'E2E test order',
    ]);
    test('order creation returns 201 or 422', in_array($orderResult['status'], [201, 422]));
    if ($orderResult['status'] === 201) {
        $orderData = $orderResult['data']['data'] ?? $orderResult['data'] ?? null;
        if ($orderData && isset($orderData['order_number'])) {
            $orderNumber = $orderData['order_number'];
            section('ORDER RETRIEVAL');
            $orderGet = req('GET', "$base/public/restaurants/bella-cucina/orders/$orderNumber");
            test('order retrieval returns 200', $orderGet['status'] === 200);
            test('order has items', isset(($orderGet['data']['data'] ?? $orderGet['data'] ?? [])['items']));
        }
    }
}

// ============================================
// DASHBOARD API TESTS (authenticated)
// ============================================
echo "\n========================================\n";
echo "  RESTAURANT DASHBOARD API TESTS\n";
echo "========================================\n";

section('AUTH - CSRF + LOGIN');
$sessionCookies = csrfLogin('owner@tablio.test', 'password');
test('login successful (cookies set)', count($sessionCookies) > 0);

$me = req('GET', "$base/auth/me", null, $sessionCookies);
test('auth/me returns 200', $me['status'] === 200);
$loginData = $me['data']['data'] ?? $me['data'] ?? null;
test('login has user data', isset($loginData['user']));
test('login has restaurant data', isset($loginData['restaurant']));
test('login has permissions', isset($loginData['permissions']));
test('login has roles in user', isset($loginData['user']['roles']));

$restaurantSlug = $loginData['restaurant']['slug'] ?? null;
test('restaurant slug available', $restaurantSlug !== null);
echo "  (using restaurant: $restaurantSlug)\n";

section('AUTH - ME');
$me = req('GET', "$base/auth/me", null, $sessionCookies);
test('auth/me returns 200', $me['status'] === 200);
$meData = $me['data']['data'] ?? $me['data'] ?? null;
test('auth/me has user', isset($meData['user']));
test('auth/me user has roles', isset($meData['user']['roles']));

if ($restaurantSlug) {
    section('DASHBOARD DATA');
    $dash = req('GET', "$base/restaurants/$restaurantSlug/dashboard", null, $sessionCookies);
    test('restaurant dashboard returns 200', $dash['status'] === 200);
    $dashData = $dash['data']['data'] ?? $dash['data'] ?? null;
    test('dashboard has stats', isset($dashData));

    section('SETTINGS');
    $settings = req('GET', "$base/restaurants/$restaurantSlug/settings", null, $sessionCookies);
    test('get settings returns 200', $settings['status'] === 200);

    section('CATEGORIES CRUD');
    $catSlug = 'e2e-test-cat-'.time();
    $catCreate = req('POST', "$base/restaurants/$restaurantSlug/categories", [
        'name' => 'E2E Test Category',
        'slug' => $catSlug,
        'sort_order' => 99,
    ], $sessionCookies);
    test('create category returns 201', $catCreate['status'] === 201);
    $catData = $catCreate['data']['data'] ?? $catCreate['data'] ?? null;
    $catId = $catData['id'] ?? null;

    if ($catId) {
        $catGet = req('GET', "$base/restaurants/$restaurantSlug/categories/$catId", null, $sessionCookies);
        test('get category returns 200', $catGet['status'] === 200);

        $catUpdate = req('POST', "$base/restaurants/$restaurantSlug/categories/$catId", [
            'name' => 'E2E Updated Category',
            '_method' => 'PUT',
        ], $sessionCookies);
        test('update category returns 200', $catUpdate['status'] === 200);

        $catDelete = req('DELETE', "$base/restaurants/$restaurantSlug/categories/$catId", null, $sessionCookies);
        test('delete category returns 200', $catDelete['status'] === 200);
    }

    section('PRODUCTS CRUD');
    $prodList = req('GET', "$base/restaurants/$restaurantSlug/products", null, $sessionCookies);
    test('list products returns 200', $prodList['status'] === 200);

    section('TABLES CRUD');
    $tableList = req('GET', "$base/restaurants/$restaurantSlug/tables", null, $sessionCookies);
    test('list tables returns 200', $tableList['status'] === 200);

    $tableCreate = req('POST', "$base/restaurants/$restaurantSlug/tables", [
        'name' => 'E2E Test Table',
        'table_number' => 9000 + rand(1, 999),
        'capacity' => 4,
    ], $sessionCookies);
    test('create table returns 201', $tableCreate['status'] === 201);
    $tableData = $tableCreate['data']['data'] ?? $tableCreate['data'] ?? null;
    $tableId = $tableData['id'] ?? null;

    if ($tableId) {
        $tableGet = req('GET', "$base/restaurants/$restaurantSlug/tables/$tableId", null, $sessionCookies);
        test('get table returns 200', $tableGet['status'] === 200);

        $tableUpdate = req('PUT', "$base/restaurants/$restaurantSlug/tables/$tableId", [
            'name' => 'E2E Updated Table',
            'capacity' => 6,
        ], $sessionCookies);
        test('update table returns 200', $tableUpdate['status'] === 200);

        $qrGen = req('POST', "$base/restaurants/$restaurantSlug/tables/$tableId/qr-code", null, $sessionCookies);
        test('generate QR returns 200', $qrGen['status'] === 200);
        $qrData = $qrGen['data']['data'] ?? $qrGen['data'] ?? null;
        test('QR has qr_code_url', isset($qrData['qr_code_url']));
        test('QR has public_url', isset($qrData['public_url']));

        $tableDelete = req('DELETE', "$base/restaurants/$restaurantSlug/tables/$tableId", null, $sessionCookies);
        test('delete table returns 200', $tableDelete['status'] === 200);
    }

    section('CASHIER ORDERS');
    $cashierOrders = req('GET', "$base/restaurants/$restaurantSlug/cashier/orders", null, $sessionCookies);
    test('cashier orders returns 200', $cashierOrders['status'] === 200);

    section('RESTAURANT UPDATE');
    $restUpdate = req('POST', "$base/restaurants/$restaurantSlug", [
        'name' => 'Bella Cucina',
        '_method' => 'PUT',
    ], $sessionCookies);
    test('update restaurant returns 200', $restUpdate['status'] === 200);

    section('SETTINGS UPDATE');
    $settingsUpdate = req('PUT', "$base/restaurants/$restaurantSlug/settings", [
        'currency' => 'ILS',
        'timezone' => 'UTC',
    ], $sessionCookies);
    test('update settings returns 200', in_array($settingsUpdate['status'], [200, 204]));
}

section('AUTH - LOGOUT');
$logout = req('POST', "$base/auth/logout", null, $sessionCookies);
test('logout returns 200', $logout['status'] === 200);

// ============================================
// SUPER ADMIN API TESTS
// ============================================
echo "\n========================================\n";
echo "  SUPER ADMIN API TESTS\n";
echo "========================================\n";

section('SUPER ADMIN LOGIN');
$superCookies = csrfLogin('admin@tablio.test', 'password');
test('super admin login successful', count($superCookies) > 0);
$saMe = req('GET', "$base/auth/me", null, $superCookies);
$superData = $saMe['data']['data'] ?? $saMe['data'] ?? null;
test('super admin has roles', isset($superData['user']['roles']));
test('super admin has super-admin role', in_array('super-admin', $superData['user']['roles'] ?? []));

section('SUPER ADMIN DASHBOARD');
$saDash = req('GET', "$base/admin/super-admin/dashboard", null, $superCookies);
test('super admin dashboard returns 200', $saDash['status'] === 200);
$saDashData = $saDash['data']['data'] ?? $saDash['data'] ?? null;
test('dashboard has data', $saDashData !== null);

section('SUPER ADMIN RESTAURANTS');
$saRestaurants = req('GET', "$base/admin/super-admin/restaurants", null, $superCookies);
test('list restaurants returns 200', $saRestaurants['status'] === 200);
$saRestData = $saRestaurants['data']['data'] ?? $saRestaurants['data'] ?? null;
test('restaurants has data', $saRestData !== null);

// Get first restaurant ID for detail test
$restId = null;
if (isset($saRestData['data']) && is_array($saRestData['data']) && count($saRestData['data']) > 0) {
    $restId = $saRestData['data'][0]['id'];
} elseif (is_array($saRestData) && isset($saRestData[0])) {
    $restId = $saRestData[0]['id'];
}

if ($restId) {
    $saRestDetail = req('GET', "$base/admin/super-admin/restaurants/$restId", null, $superCookies);
    test('restaurant detail returns 200', $saRestDetail['status'] === 200);
}

section('SUPER ADMIN PLANS');
$saPlans = req('GET', "$base/admin/super-admin/plans", null, $superCookies);
test('list plans returns 200', $saPlans['status'] === 200);

$planCreate = req('POST', "$base/admin/super-admin/plans", [
    'name' => 'E2E Test Plan',
    'slug' => 'e2e-test-plan-'.time(),
    'price_monthly' => 29.99,
    'price_yearly' => 299.99,
    'description' => 'Test plan',
    'features' => ['feature1', 'feature2'],
    'max_products' => 100,
    'max_tables' => 50,
    'max_employees' => 10,
    'max_storage_mb' => 5000,
], $superCookies);
test('create plan returns 201', $planCreate['status'] === 201);
$planId = ($planCreate['data']['data'] ?? $planCreate['data'] ?? [])['id'] ?? null;

if ($planId) {
    $planGet = req('GET', "$base/admin/super-admin/plans/$planId", null, $superCookies);
    test('get plan returns 200', $planGet['status'] === 200);

    $planUpdate = req('PUT', "$base/admin/super-admin/plans/$planId", [
        'name' => 'E2E Updated Plan',
        'price_monthly' => 49.99,
    ], $superCookies);
    test('update plan returns 200', $planUpdate['status'] === 200);

    $planDelete = req('DELETE', "$base/admin/super-admin/plans/$planId", null, $superCookies);
    test('delete plan returns 200/204', in_array($planDelete['status'], [200, 204]));
}

section('SUPER ADMIN SUBSCRIPTIONS');
$saSubs = req('GET', "$base/admin/super-admin/subscriptions", null, $superCookies);
test('list subscriptions returns 200', $saSubs['status'] === 200);

section('SUPER ADMIN USERS');
$saUsers = req('GET', "$base/admin/super-admin/users", null, $superCookies);
test('list users returns 200', $saUsers['status'] === 200);
$saUsersData = $saUsers['data']['data'] ?? $saUsers['data'] ?? null;
test('users has data', $saUsersData !== null);

section('SUPER ADMIN ANALYTICS');
$saAnalytics = req('GET', "$base/admin/super-admin/analytics", null, $superCookies);
test('analytics returns 200', $saAnalytics['status'] === 200);

section('SUPER ADMIN SUPPORT TICKETS');
$saTickets = req('GET', "$base/admin/super-admin/support-tickets", null, $superCookies);
test('list support tickets returns 200', $saTickets['status'] === 200);

$ticketCreate = req('POST', "$base/admin/super-admin/support-tickets", [
    'restaurant_id' => $restId ?? ($loginData['restaurant']['id'] ?? null),
    'subject' => 'E2E Test Ticket',
    'description' => 'Test ticket description',
    'priority' => 'normal',
], $superCookies);
test('create support ticket returns 201', $ticketCreate['status'] === 201);
$ticketId = ($ticketCreate['data']['data'] ?? $ticketCreate['data'] ?? [])['id'] ?? null;

if ($ticketId) {
    $ticketGet = req('GET', "$base/admin/super-admin/support-tickets/$ticketId", null, $superCookies);
    test('get support ticket returns 200', $ticketGet['status'] === 200);

    $ticketResolve = req('POST', "$base/admin/super-admin/support-tickets/$ticketId/resolve", null, $superCookies);
    test('resolve support ticket returns 200', $ticketResolve['status'] === 200);
}

section('SUPER ADMIN ANNOUNCEMENTS');
$saAnns = req('GET', "$base/admin/super-admin/announcements", null, $superCookies);
test('list announcements returns 200', $saAnns['status'] === 200);

$annCreate = req('POST', "$base/admin/super-admin/announcements", [
    'title' => 'E2E Test Announcement',
    'body' => 'Test announcement body content',
    'type' => 'info',
], $superCookies);
test('create announcement returns 201', $annCreate['status'] === 201);
$annId = ($annCreate['data']['data'] ?? $annCreate['data'] ?? [])['id'] ?? null;

if ($annId) {
    $annUpdate = req('PUT', "$base/admin/super-admin/announcements/$annId", [
        'title' => 'E2E Updated Announcement',
        'body' => 'Updated body content',
    ], $superCookies);
    test('update announcement returns 200', $annUpdate['status'] === 200);

    $annDelete = req('DELETE', "$base/admin/super-admin/announcements/$annId", null, $superCookies);
    test('delete announcement returns 200/204', in_array($annDelete['status'], [200, 204]));
}

section('SUPER ADMIN SETTINGS');
$saSettings = req('GET', "$base/admin/super-admin/settings", null, $superCookies);
test('get settings returns 200', $saSettings['status'] === 200);

section('SUPER ADMIN UNAUTHORIZED TEST');
$unauthDash = req('GET', "$base/admin/super-admin/dashboard");
test('unauthorized super admin dashboard returns 401', in_array($unauthDash['status'], [401, 403]));

section('SUPER ADMIN LOGOUT');
$superLogout = req('POST', "$base/auth/logout", null, $superCookies);
test('super admin logout returns 200', $superLogout['status'] === 200);

// ============================================
// FINAL RESULTS
// ============================================
echo "\n========================================\n";
echo "  RESULTS: $pass passed, $fail failed\n";
echo "========================================\n";

if ($fail > 0) {
    echo "\nFAILED TESTS:\n";
    foreach ($errors as $e) {
        echo "  - $e\n";
    }
}
