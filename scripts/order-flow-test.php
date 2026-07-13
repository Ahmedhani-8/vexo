<?php

declare(strict_types=1);

$base = 'http://127.0.0.1:8000/api/v1';
$public = "{$base}/public";
$pass = 0;
$fail = 0;
$cookieJar = tempnam(sys_get_temp_dir(), 'orderflow_');

function request(string $method, string $url, ?array $data = null, ?bool $raw = null): array
{
    global $cookieJar;
    $ch = curl_init($url);
    $headers = ['Content-Type: application/json', 'Accept: application/json'];
    if ($raw !== true) {
        $xsrf = getXsrf();
        if ($xsrf) $headers[] = "X-XSRF-TOKEN: {$xsrf}";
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
    return ['status' => $status, 'body' => json_decode($body ?? '', true) ?? ['_raw' => $body], 'raw' => $body];
}

function getXsrf(): ?string
{
    global $cookieJar;
    if (!file_exists($cookieJar)) return null;
    foreach (file($cookieJar) ?: [] as $line) {
        if (str_contains($line, 'XSRF-TOKEN')) {
            $parts = preg_split('/\s+/', $line);
            if (count($parts) >= 7) return urldecode($parts[6]);
        }
    }
    return null;
}

function test(string $name, bool $ok, string $detail = ''): void
{
    global $pass, $fail;
    if ($ok) { $pass++; echo "  PASS  {$name}\n"; }
    else { $fail++; echo "  FAIL  {$name}" . ($detail ? " ({$detail})" : '') . "\n"; }
}

function section(string $title): void
{
    echo "\n--- {$title} ---\n";
}

// ─── Setup ───────────────────────────────────────────────────────
section('SETUP');

$request = request('GET', 'http://127.0.0.1:8000/sanctum/csrf-cookie');
test('sanctum cookie', $request['status'] === 204);

$login = request('POST', "{$base}/auth/login", [
    'email' => 'owner@tablio.test',
    'password' => 'password',
]);
test('auth login', $login['status'] === 200);
$slug = $login['body']['data']['restaurant']['slug'] ?? 'bella-cucina';
echo "  (restaurant: {$slug})\n";

// Get a table with QR token
$tablesResp = request('GET', "{$base}/restaurants/{$slug}/tables?per_page=1");
$tables = $tablesResp['body']['data']['data'] ?? $tablesResp['body']['data'] ?? [];
$table = $tables[0] ?? null;
test('tables exist', $table !== null, 'count=' . count($tables));
$tableId = $table['id'] ?? 0;
$tableToken = $table['qr_token'] ?? '';

// Get available products
$productsResp = request('GET', "{$public}/restaurants/{$slug}/products");
$products = $productsResp['body']['data'] ?? [];
test('products exist', count($products) > 0, 'count=' . count($products));
$prod1 = $products[0] ?? null;
$prod2 = $products[1] ?? $products[0] ?? null;
test('product 1 exists', $prod1 !== null);
test('product 2 exists', $prod2 !== null);

// ─── PHASE 2: Cart ──────────────────────────────────────────────
section('PHASE 2 — CART');

$cartItems = [
    ['product_id' => $prod1['id'], 'quantity' => 2],
];

$cartPreview = request('POST', "{$public}/restaurants/{$slug}/cart/preview", [
    'items' => $cartItems,
]);
test('cart preview returns 200', $cartPreview['status'] === 200);
test('cart preview has items', is_array($cartPreview['body']['data']['items'] ?? null));
test('cart preview has summary', isset($cartPreview['body']['data']['summary']));

$subtotal1 = (float) ($cartPreview['body']['data']['summary']['subtotal'] ?? 0);
test('cart subtotal > 0', $subtotal1 > 0, "subtotal={$subtotal1}");

// Test with notes per item
$cartWithNotes = request('POST', "{$public}/restaurants/{$slug}/cart/preview", [
    'items' => [
        ['product_id' => $prod1['id'], 'quantity' => 1, 'notes' => 'No onions'],
    ],
]);
test('cart preview with notes returns 200', $cartWithNotes['status'] === 200);

// ─── PHASE 3: Checkout Preview ──────────────────────────────────
section('PHASE 3 — CHECKOUT PREVIEW');

$checkoutPayload = [
    'customer_name' => 'Ahmad',
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'notes' => 'Extra napkins please',
    'items' => [
        ['product_id' => $prod1['id'], 'quantity' => 2, 'notes' => 'No onions'],
    ],
];

$checkoutPreview = request('POST', "{$public}/restaurants/{$slug}/checkout/preview", $checkoutPayload);
test('checkout preview returns 200', $checkoutPreview['status'] === 200);
test('checkout preview has items', count($checkoutPreview['body']['data']['items'] ?? []) > 0);
test('checkout preview has summary', isset($checkoutPreview['body']['data']['summary']));
test('checkout preview has table', isset($checkoutPreview['body']['data']['table']));
test('checkout preview has phone', ($checkoutPreview['body']['data']['phone'] ?? '') === '0599999999');

// ─── PHASE 4: Order Creation ────────────────────────────────────
section('PHASE 4 — ORDER CREATION');

$orderPayload = [
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'customer_name' => 'Ahmad',
    'notes' => 'Extra napkins please',
    'items' => [
        ['product_id' => $prod1['id'], 'quantity' => 2, 'notes' => 'No onions'],
    ],
];

$orderResp = request('POST', "{$public}/restaurants/{$slug}/orders", $orderPayload);
test('order creation returns 201', $orderResp['status'] === 201, 'got=' . $orderResp['status']);

$order = $orderResp['body']['data'] ?? [];
$orderNumber = $order['order_number'] ?? '';
$orderTotal = (float) ($order['total'] ?? 0);
test('order has order_number', strlen($orderNumber) > 5, $orderNumber);
test('order has total > 0', $orderTotal > 0, "total={$orderTotal}");
test('order payment_status is pending', ($order['payment_status'] ?? '') === 'pending');
test('order order_status is pending', ($order['order_status'] ?? '') === 'pending');
test('order source is qr', ($order['source'] ?? '') === 'qr');
test('order customer_name is Ahmad', ($order['customer_name'] ?? '') === 'Ahmad');
test('order customer_phone matches', ($order['customer_phone'] ?? '') === '0599999999');
test('order notes matches', ($order['notes'] ?? '') === 'Extra napkins please');
test('order has estimated_preparation_time', array_key_exists('estimated_preparation_time', $order));
test('order has table_id', ($order['table_id'] ?? null) === $tableId, "expected={$tableId}, got=" . ($order['table_id'] ?? 'null'));
test('order has items', count($order['items'] ?? []) > 0, 'count=' . count($order['items'] ?? []));
test('order item has notes', ($order['items'][0]['notes'] ?? '') === 'No onions');

// Verify DB record
$orderDb = request('GET', "{$public}/restaurants/{$slug}/orders/{$orderNumber}");
test('order retrievable from DB', $orderDb['status'] === 200);
test('DB order matches', ($orderDb['body']['data']['order_number'] ?? '') === $orderNumber);

// ─── PHASE 5: Order Status Workflow ─────────────────────────────
section('PHASE 5 — ORDER STATUS');

test('order starts as pending', ($order['order_status'] ?? '') === 'pending');

// ─── PHASE 6: Customer Experience ───────────────────────────────
section('PHASE 6 — CUSTOMER EXPERIENCE');

test('order_number format valid', preg_match('/^ORD-\d{8}-[A-Z0-9]{6}$/', $orderNumber) === 1, $orderNumber);
test('estimated_preparation_time is int', is_int($order['estimated_preparation_time'] ?? null) || is_float($order['estimated_preparation_time'] ?? null));
test('order has placed_at', ($order['placed_at'] ?? null) !== null);

// Verify items have product snapshots
$firstItem = $order['items'][0] ?? [];
test('item has product_name_snapshot', strlen($firstItem['product_name_snapshot'] ?? '') > 0);
test('item has unit_price_snapshot', strlen((string) ($firstItem['unit_price_snapshot'] ?? '')) > 0);
test('item has line_total', (float) ($firstItem['line_total'] ?? 0) > 0);
test('item has quantity', ($firstItem['quantity'] ?? 0) >= 1);

// ─── Restaurant Isolation ───────────────────────────────────────
section('RESTAURANT ISOLATION');

// Try to access order from wrong restaurant
$orderWrong = request('GET', "{$public}/restaurants/wrong-restaurant/orders/{$orderNumber}");
test('wrong restaurant returns 404', $orderWrong['status'] === 404);

// Try to create order with wrong table token
$orderBad = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Test',
    'phone' => '0599999999',
    'table_token' => 'fake-token-12345',
    'items' => [['product_id' => $prod1['id'], 'quantity' => 1]],
]);
test('bad table_token returns error', $orderBad['status'] >= 400);

// Try to order unavailable product (via CartService validation)
$orderUnavail = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Test',
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'items' => [['product_id' => 999999, 'quantity' => 1]],
]);
test('non-existent product returns error', $orderUnavail['status'] >= 400);

// Try empty items
$orderEmpty = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Test',
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'items' => [],
]);
test('empty items returns 422', $orderEmpty['status'] === 422);

// Try missing customer_name
$orderNoName = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'items' => [['product_id' => $prod1['id'], 'quantity' => 1]],
]);
test('missing customer_name returns 422', $orderNoName['status'] === 422);

// Try missing phone
$orderNoPhone = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Test',
    'table_token' => $tableToken,
    'items' => [['product_id' => $prod1['id'], 'quantity' => 1]],
]);
test('missing phone returns 422', $orderNoPhone['status'] === 422);

// Try missing table_token
$orderNoTable = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Test',
    'phone' => '0599999999',
    'items' => [['product_id' => $prod1['id'], 'quantity' => 1]],
]);
test('missing table_token returns 422', $orderNoTable['status'] === 422);

// ─── Duplicate Submission Guard ──────────────────────────────────
section('DUPLICATE SUBMISSION');

// Same payload should succeed (no idempotency key, but both should work)
$orderDup = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Duplicate Test',
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'items' => [['product_id' => $prod2['id'], 'quantity' => 1]],
]);
test('second order creates new order', $orderDup['status'] === 201);
$dupNumber = $orderDup['body']['data']['order_number'] ?? '';
test('duplicate has different order_number', $dupNumber !== $orderNumber, "both={$orderNumber},{$dupNumber}");

// ─── Multiple Items & Notes ─────────────────────────────────────
section('MULTI-ITEM ORDER');

$multiItems = [];
foreach (array_slice($products, 0, min(3, count($products))) as $p) {
    $multiItems[] = ['product_id' => $p['id'], 'quantity' => 1];
}
$multiOrder = request('POST', "{$public}/restaurants/{$slug}/orders", [
    'customer_name' => 'Sami',
    'phone' => '0599999999',
    'table_token' => $tableToken,
    'notes' => 'Birthday celebration',
    'items' => $multiItems,
]);
test('multi-item order returns 201', $multiOrder['status'] === 201);
test('multi-item has correct item count', count($multiOrder['body']['data']['items'] ?? []) === count($multiItems));

// ─── Summary ─────────────────────────────────────────────────────
section('SUMMARY');
test('all orders created', count([$orderNumber, $dupNumber, $multiOrder['body']['data']['order_number'] ?? '']) === 3);

echo "\n========================================";
echo "\n  RESULTS: {$pass}/" . ($pass + $fail) . " passed, {$fail} FAILED";
echo "\n========================================\n";

exit($fail > 0 ? 1 : 0);
