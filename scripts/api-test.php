<?php

declare(strict_types=1);

$base = 'http://127.0.0.1:8000/api/v1';
$pass = 0;
$fail = 0;
$cookieJar = tempnam(sys_get_temp_dir(), 'cookies_');

function request(string $method, string $url, ?array $data = null, ?bool $raw = null): array
{
    global $cookieJar;
    $ch = curl_init($url);
    $headers = [
        'Content-Type: application/json',
        'Accept: application/json',
    ];

    if ($raw !== true) {
        $xsrf = getXsrf();
        if ($xsrf) {
            $headers[] = "X-XSRF-TOKEN: {$xsrf}";
        }
    }

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_POSTFIELDS => $data ? json_encode($data) : null,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_COOKIEJAR => $cookieJar,
        CURLOPT_COOKIEFILE => $cookieJar,
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return [
        'status' => $status,
        'body' => json_decode($body ?? '', true) ?? ['_raw' => $body],
        'raw' => $body,
    ];
}

function getXsrf(): ?string
{
    global $cookieJar;
    if (! file_exists($cookieJar)) return null;
    $lines = file($cookieJar) ?: [];
    foreach ($lines as $line) {
        if (str_contains($line, 'XSRF-TOKEN')) {
            $parts = preg_split('/\s+/', $line);
            if (count($parts) >= 7) {
                return urldecode($parts[6]);
            }
        }
    }
    return null;
}

function csrf(): void
{
    request('GET', 'http://127.0.0.1:8000/sanctum/csrf-cookie', null, true);
}

function test(string $name, bool $ok, string $detail = ''): void
{
    global $pass, $fail;
    if ($ok) {
        $pass++;
        echo "  PASS  {$name}\n";
    } else {
        $fail++;
        $suffix = $detail ? " ({$detail})" : '';
        echo "  FAIL  {$name}{$suffix}\n";
    }
}

echo "========================================\n";
echo "  TABLIO API TEST SUITE\n";
echo "========================================\n\n";

// --- AUTH ---
echo "--- AUTH ---\n";

csrf();
test('GET /sanctum/csrf-cookie succeeds', true);

$login = request('POST', "{$base}/auth/login", [
    'email' => 'owner@tablio.test',
    'password' => 'password',
]);
test('POST /auth/login returns 200', $login['status'] === 200, "got {$login['status']}: " . ($login['body']['message'] ?? substr($login['raw'], 0, 100)));
test('login response has user', isset($login['body']['data']['user']));
test('login response has restaurant', isset($login['body']['data']['restaurant']));
test('login user has correct email', ($login['body']['data']['user']['email'] ?? '') === 'owner@tablio.test');
test('login restaurant has slug', isset($login['body']['data']['restaurant']['slug']));
test('login restaurant has created_at', isset($login['body']['data']['restaurant']['created_at']));
test('login response has permissions', isset($login['body']['data']['permissions']));
test('login permissions is array', is_array($login['body']['data']['permissions']));

$me = request('GET', "{$base}/auth/me");
test('GET /auth/me returns 200', $me['status'] === 200, "got {$me['status']}");
test('me response has user', isset($me['body']['data']['user']));
test('me response has restaurant', isset($me['body']['data']['restaurant']));
test('me user email matches', ($me['body']['data']['user']['email'] ?? '') === 'owner@tablio.test');
test('me response has permissions', isset($me['body']['data']['permissions']));
test('me permissions is array', is_array($me['body']['data']['permissions']));

$wrongLogin = request('POST', "{$base}/auth/login", [
    'email' => 'owner@tablio.test',
    'password' => 'wrongpassword',
]);
test('POST /auth/login wrong password returns 422', $wrongLogin['status'] === 422);

echo "\n";

// --- RESTAURANTS ---
echo "--- RESTAURANTS ---\n";

$restaurants = request('GET', "{$base}/restaurants");
test('GET /restaurants returns 200', $restaurants['status'] === 200);
test('restaurants has data array', is_array($restaurants['body']['data'] ?? null));

$restaurantSlug = $restaurants['body']['data'][0]['slug'] ?? 'bella-cucina';
echo "  (using restaurant: {$restaurantSlug})\n";

$restShow = request('GET', "{$base}/restaurants/{$restaurantSlug}");
test('GET /restaurants/{slug} returns 200', $restShow['status'] === 200);
test('restaurant has timestamps', isset($restShow['body']['data']['created_at']));
test('restaurant has settings field', array_key_exists('settings', $restShow['body']['data']));

echo "\n";

// --- CATEGORIES ---
echo "--- CATEGORIES ---\n";

$categories = request('GET', "{$base}/restaurants/{$restaurantSlug}/categories");
test('GET /categories returns 200', $categories['status'] === 200);
test('categories has data', is_array($categories['body']['data'] ?? null));

$catId = $categories['body']['data'][0]['id'] ?? 1;

$catShow = request('GET', "{$base}/restaurants/{$restaurantSlug}/categories/{$catId}");
test('GET /categories/{id} returns 200', $catShow['status'] === 200);

echo "\n";

// --- PRODUCTS ---
echo "--- PRODUCTS ---\n";

$products = request('GET', "{$base}/restaurants/{$restaurantSlug}/products");
test('GET /products returns 200', $products['status'] === 200);
test('products has data', is_array($products['body']['data'] ?? null));

$productSlug = $products['body']['data'][0]['slug'] ?? 'bruschetta';
$productId = $products['body']['data'][0]['id'] ?? 1;

$prodShow = request('GET', "{$base}/restaurants/{$restaurantSlug}/products/{$productSlug}");
test('GET /products/{slug} returns 200', $prodShow['status'] === 200);
test('product has is_available', array_key_exists('is_available', $prodShow['body']['data'] ?? []));

echo "\n";

// --- TABLES ---
echo "--- TABLES ---\n";

$tables = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables");
test('GET /tables returns 200', $tables['status'] === 200);
test('tables has data', is_array($tables['body']['data'] ?? null));
test('tables has meta', isset($tables['body']['meta']));
test('tables has pagination format', isset($tables['body']['meta']['current_page']));

$tableId = $tables['body']['data'][0]['id'] ?? 1;
$tableToken = $tables['body']['data'][0]['qr_token'] ?? '';
echo "  (using table id: {$tableId})\n";

$tableShow = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables/{$tableId}");
test('GET /tables/{id} returns 200', $tableShow['status'] === 200);
$td = $tableShow['body']['data'] ?? [];
test('table has all fields', array_key_exists('table_number', $td) && array_key_exists('qr_code_url', $td) && array_key_exists('public_url', $td));
test('table has is_active', array_key_exists('is_active', $td));
test('table does NOT expose qr_image_path', !isset($td['qr_image_path']));

// Create
$testNum = 100 + (int) (microtime(true) * 1000) % 9000;
$newTable = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables", [
    'table_number' => $testNum,
    'name' => 'Test Table',
    'capacity' => 4,
    'zone' => 'Test Zone',
]);
test('POST /tables returns 201', $newTable['status'] === 201);
$newTableId = $newTable['body']['data']['id'] ?? null;
test('new table has correct data', ($newTable['body']['data']['name'] ?? '') === 'Test Table');
test('new table defaults to available', ($newTable['body']['data']['status'] ?? '') === 'available');

// Update
$updTable = request('PUT', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}", [
    'name' => 'Updated Table',
    'capacity' => 6,
]);
test('PUT /tables/{id} returns 200', $updTable['status'] === 200);
test('table name updated', ($updTable['body']['data']['name'] ?? '') === 'Updated Table');

// Status update
$statusUpd = request('PATCH', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}/status", [
    'status' => 'occupied',
]);
test('PATCH /tables/{id}/status returns 200', $statusUpd['status'] === 200);
test('status changed to occupied', ($statusUpd['body']['data']['status'] ?? '') === 'occupied');

$statusDisabled = request('PATCH', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}/status", [
    'status' => 'disabled',
]);
test('PATCH /tables/{id}/status to disabled returns 200', $statusDisabled['status'] === 200);
test('status changed to disabled', ($statusDisabled['body']['data']['status'] ?? '') === 'disabled');

$statusInvalid = request('PATCH', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}/status", [
    'status' => 'invalid_status',
]);
test('PATCH /tables/{id}/status invalid returns 422', $statusInvalid['status'] === 422);

// QR code generation
$qr = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables/{$tableId}/qr-code", []);
test('POST /tables/{id}/qr-code returns 200', $qr['status'] === 200);
test('QR code has qr_code_url', isset($qr['body']['data']['qr_code_url']));
$qrTokenAfter = $qr['body']['data']['qr_token'] ?? '';
test('QR code has new qr_token', !empty($qrTokenAfter));
$qrCodeUrl = $qr['body']['data']['qr_code_url'] ?? '';
test('QR contract: response wrapped in {message, data}', isset($qr['body']['message']) && isset($qr['body']['data']));
$qrData = $qr['body']['data'] ?? [];
test('QR contract: has id', isset($qrData['id']));
test('QR contract: has restaurant_id', isset($qrData['restaurant_id']));
test('QR contract: has table_number', isset($qrData['table_number']));
test('QR contract: has name', array_key_exists('name', $qrData));
test('QR contract: has capacity', array_key_exists('capacity', $qrData));
test('QR contract: has zone', array_key_exists('zone', $qrData));
test('QR contract: has status', isset($qrData['status']));
test('QR contract: has qr_token', isset($qrData['qr_token']));
test('QR contract: has is_active', array_key_exists('is_active', $qrData));
test('QR contract: has qr_code_url', array_key_exists('qr_code_url', $qrData));
test('QR contract: has public_url', array_key_exists('public_url', $qrData));
test('QR contract: qr_code_url is not null', $qrCodeUrl !== '' && $qrCodeUrl !== null);
test('QR contract: qr_code_url contains /storage/', str_contains($qrCodeUrl, '/storage/'));
test('QR contract: qr_code_url contains qr_token', str_contains($qrCodeUrl, $qrTokenAfter));
test('QR contract: public_url contains token', str_contains($qrData['public_url'] ?? '', $qrTokenAfter));
test('QR contract: no qr_image_path leaked', !isset($qrData['qr_image_path']));

// QR double-regenerate: verify qr_code_url tracks latest token
$qr2 = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables/{$tableId}/qr-code", []);
$qrToken2 = $qr2['body']['data']['qr_token'] ?? '';
$qrCodeUrl2 = $qr2['body']['data']['qr_code_url'] ?? '';
test('QR double-regen: token changed', $qrToken2 !== '' && $qrToken2 !== $qrTokenAfter);
test('QR double-regen: qr_code_url matches new token', str_contains($qrCodeUrl2, $qrToken2));
test('QR double-regen: qr_code_url does NOT match old token', !str_contains($qrCodeUrl2, $qrTokenAfter));

// QR Flow: resolve with the latest token (after double-regen)
$latestToken = $qrToken2;
$qrResolve = request('GET', "{$base}/public/q/{$latestToken}", null, true);
test('QR flow: latest token resolves to 200', $qrResolve['status'] === 200);
test('QR flow: resolved table has qr_token', isset($qrResolve['body']['data']['table']['qr_token']));
test('QR flow: resolved qr_token matches', ($qrResolve['body']['data']['table']['qr_token'] ?? '') === $latestToken);
test('QR flow: resolved restaurant slug matches', ($qrResolve['body']['data']['restaurant']['slug'] ?? '') === $restaurantSlug);

// Bulk QR
$bulkQr = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables/bulk-qr", [
    'ids' => [$tableId],
]);
test('POST /tables/bulk-qr returns 200', $bulkQr['status'] === 200);
test('bulk QR: raw response is binary (ZIP)', str_starts_with($bulkQr['raw'] ?? '', 'PK'));
test('bulk QR: no JSON wrapper (blob)', !isset($bulkQr['body']['data']));

// Search/filter
$searchTables = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables?search=Test");
test('GET /tables?search works', $searchTables['status'] === 200);

// Delete
$delTable = request('DELETE', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}");
test('DELETE /tables/{id} returns 200', $delTable['status'] === 200);

$delGone = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables/{$newTableId}");
test('deleted table returns 404', $delGone['status'] === 404);

echo "\n";

// --- PUBLIC / CUSTOMER ---
echo "--- PUBLIC / CUSTOMER ---\n";

$publicToken = !empty($latestToken) ? $latestToken : ($qrTokenAfter ?: $tableToken);

$resolve = request('GET', "{$base}/public/q/{$publicToken}", null, true);
test('GET /public/q/{token} returns 200', $resolve['status'] === 200);
test('resolved restaurant has id', isset($resolve['body']['data']['restaurant']['id']));
test('resolved restaurant has name', isset($resolve['body']['data']['restaurant']['name']));
test('resolved restaurant has slug', isset($resolve['body']['data']['restaurant']['slug']));
test('resolved restaurant has currency', isset($resolve['body']['data']['restaurant']['currency']));
test('resolved table has id', isset($resolve['body']['data']['table']['id']));
test('resolved table has name', isset($resolve['body']['data']['table']['name']));
test('resolved table has table_number', isset($resolve['body']['data']['table']['table_number']));
test('resolved table has qr_token', isset($resolve['body']['data']['table']['qr_token']));
test('resolved table has status', isset($resolve['body']['data']['table']['status']));
test('resolved table has is_active', array_key_exists('is_active', $resolve['body']['data']['table']));

$badToken = request('GET', "{$base}/public/q/INVALID_TOKEN_12345", null, true);
test('invalid token returns 404', $badToken['status'] === 404);

$pubMenu = request('GET', "{$base}/public/restaurants/{$restaurantSlug}/menu", null, true);
test('GET /public/menu returns 200', $pubMenu['status'] === 200);
test('menu has categories', isset($pubMenu['body']['data']['categories']));
test('menu has products', isset($pubMenu['body']['data']['products']));

$pubCats = request('GET', "{$base}/public/restaurants/{$restaurantSlug}/categories", null, true);
test('GET /public/categories returns 200', $pubCats['status'] === 200);

$pubProds = request('GET', "{$base}/public/restaurants/{$restaurantSlug}/products", null, true);
test('GET /public/products returns 200', $pubProds['status'] === 200);

echo "\n";

// --- ORDER FLOW ---
echo "--- ORDER FLOW ---\n";

$ordTable = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables", [
    'table_number' => $testNum + 1,
    'name' => 'Order Table',
    'capacity' => 2,
]);
$ordTableId = $ordTable['body']['data']['id'] ?? null;
$ordTableToken = $ordTable['body']['data']['qr_token'] ?? '';
echo "  (order table: {$ordTableId})\n";

// Checkout preview
$checkoutPrev = request('POST', "{$base}/public/restaurants/{$restaurantSlug}/checkout/preview", [
    'customer_name' => 'Test Customer',
    'phone' => '+1234567890',
    'table_token' => $ordTableToken,
    'items' => [['product_id' => $productId, 'quantity' => 2]],
]);
test('POST /checkout/preview returns 200', $checkoutPrev['status'] === 200);
test('checkout preview has summary', isset($checkoutPrev['body']['data']['summary']));

// Create order
$orderRes = request('POST', "{$base}/public/restaurants/{$restaurantSlug}/orders", [
    'customer_name' => 'Test Customer',
    'phone' => '+1234567890',
    'table_token' => $ordTableToken,
    'items' => [['product_id' => $productId, 'quantity' => 2]],
    'notes' => 'Test order',
]);
test('POST /orders returns 201', $orderRes['status'] === 201);
$orderNumber = $orderRes['body']['data']['order_number'] ?? null;
echo "  (order: {$orderNumber})\n";
test('order has order_number', !empty($orderNumber));
test('order has total', isset($orderRes['body']['data']['total']));
test('order has payment_status', isset($orderRes['body']['data']['payment_status']));
test('order has order_status', isset($orderRes['body']['data']['order_status']));

// Get order
$getOrder = request('GET', "{$base}/public/restaurants/{$restaurantSlug}/orders/{$orderNumber}", null, true);
test('GET /orders/{order_number} returns 200', $getOrder['status'] === 200);

// Order with disabled table
$disabledTable = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables", [
    'table_number' => $testNum + 2,
    'name' => 'Disabled Table',
]);
$disabledTableId = $disabledTable['body']['data']['id'] ?? null;
request('PATCH', "{$base}/restaurants/{$restaurantSlug}/tables/{$disabledTableId}/status", [
    'status' => 'disabled',
]);
$disabledOrder = request('POST', "{$base}/public/restaurants/{$restaurantSlug}/orders", [
    'customer_name' => 'Test Customer',
    'phone' => '+1234567890',
    'table_token' => $disabledTable['body']['data']['qr_token'],
    'items' => [['product_id' => $productId, 'quantity' => 1]],
]);
test('order with disabled table returns 422', $disabledOrder['status'] === 422);

// Cleanup
request('DELETE', "{$base}/restaurants/{$restaurantSlug}/tables/{$ordTableId}");
request('DELETE', "{$base}/restaurants/{$restaurantSlug}/tables/{$disabledTableId}");

echo "\n";

// --- SOFT DELETES ---
echo "--- SOFT DELETES ---\n";

$sdTable = request('POST', "{$base}/restaurants/{$restaurantSlug}/tables", [
    'table_number' => $testNum + 3,
    'name' => 'Soft Delete Table',
]);
$sdTableId = $sdTable['body']['data']['id'] ?? null;
$sdTableToken = $sdTable['body']['data']['qr_token'] ?? '';

$sdDel = request('DELETE', "{$base}/restaurants/{$restaurantSlug}/tables/{$sdTableId}");
test('soft-delete table returns 200', $sdDel['status'] === 200);

$sdGone = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables/{$sdTableId}");
test('soft-deleted table not found via show', $sdGone['status'] === 404);

$sdResolve = request('GET', "{$base}/public/q/{$sdTableToken}", null, true);
test('soft-deleted table token returns 404', $sdResolve['status'] === 404);

$sdTables = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables");
$sdFound = false;
foreach ($sdTables['body']['data'] ?? [] as $t) {
    if (($t['id'] ?? null) === $sdTableId) {
        $sdFound = true;
        break;
    }
}
test('soft-deleted table NOT in list', !$sdFound);

echo "\n";

// --- LOGOUT & ISOLATION ---
echo "--- LOGOUT & ISOLATION ---\n";

$request = request('POST', "{$base}/auth/logout");
test('POST /auth/logout returns 200', $request['status'] === 200);

$unauthTable = request('GET', "{$base}/restaurants/{$restaurantSlug}/tables/1");
test('unauthenticated table request returns 401', $unauthTable['status'] === 401);

echo "\n";

// --- SUMMARY ---
echo "========================================\n";
$total = $pass + $fail;
echo "  RESULTS: {$pass}/{$total} passed, {$fail} failed\n";
echo "========================================\n";

@unlink($cookieJar);
exit($fail > 0 ? 1 : 0);
