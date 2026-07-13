<?php

declare(strict_types=1);

$base = 'http://127.0.0.1:8000/api/v1';
$pass = 0;
$fail = 0;
$cookieJar = tempnam(sys_get_temp_dir(), 'menu_');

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

echo "========================================\n";
echo "  MENU MANAGEMENT TEST SUITE\n";
echo "========================================\n\n";

// --- SETUP ---
echo "--- SETUP ---\n";
$ch = curl_init('http://127.0.0.1:8000/sanctum/csrf-cookie');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $cookieJar]);
curl_exec($ch);
curl_close($ch);

$login = request('POST', "{$base}/auth/login", ['email' => 'owner@tablio.test', 'password' => 'password']);
test('auth login', $login['status'] === 200);
$slug = $login['body']['data']['restaurant']['slug'] ?? 'bella-cucina';
echo "  (restaurant: {$slug})\n\n";

// ==============================
// CATEGORY MANAGEMENT
// ==============================
echo "--- CATEGORY MANAGEMENT ---\n";

// Create categories
$cat1 = request('POST', "{$base}/restaurants/{$slug}/categories", [
    'name' => 'Appetizers',
    'slug' => 'appetizers-test-' . uniqid(),
    'sort_order' => 0,
]);
test('create cat 1 returns 201', $cat1['status'] === 201, "got {$cat1['status']}");
$cat1Id = $cat1['body']['data']['id'] ?? null;

$cat2 = request('POST', "{$base}/restaurants/{$slug}/categories", [
    'name' => 'Mains',
    'slug' => 'mains-test-' . uniqid(),
    'sort_order' => 1,
]);
test('create cat 2 returns 201', $cat2['status'] === 201);
$cat2Id = $cat2['body']['data']['id'] ?? null;

$cat3 = request('POST', "{$base}/restaurants/{$slug}/categories", [
    'name' => 'Desserts',
    'slug' => 'desserts-test-' . uniqid(),
    'sort_order' => 2,
]);
test('create cat 3 returns 201', $cat3['status'] === 201);
$cat3Id = $cat3['body']['data']['id'] ?? null;

// Verify category resource fields
$catData = $cat1['body']['data'] ?? [];
test('cat has id', isset($catData['id']));
test('cat has name', isset($catData['name']));
test('cat has slug', isset($catData['slug']));
test('cat has sort_order', array_key_exists('sort_order', $catData));
test('cat has is_active', array_key_exists('is_active', $catData));
test('cat has image_url', array_key_exists('image_url', $catData));

// Update category
$updCat = request("PUT", "{$base}/restaurants/{$slug}/categories/{$cat1Id}", [
    'name' => 'Appetizers Updated',
]);
test('update cat returns 200', $updCat['status'] === 200);
test('cat name updated', ($updCat['body']['data']['name'] ?? '') === 'Appetizers Updated');

// Toggle category active
$toggleCat = request("PUT", "{$base}/restaurants/{$slug}/categories/{$cat1Id}", [
    'is_active' => false,
]);
test('toggle cat active returns 200', $toggleCat['status'] === 200);
test('cat is_active is false', ($toggleCat['body']['data']['is_active'] ?? true) === false);

$toggleCatBack = request("PUT", "{$base}/restaurants/{$slug}/categories/{$cat1Id}", [
    'is_active' => true,
]);
test('toggle cat active back returns 200', $toggleCatBack['status'] === 200);

// REORDER categories
$reorder = request("PATCH", "{$base}/restaurants/{$slug}/categories/reorder", [
    'items' => [
        ['id' => $cat3Id, 'sort_order' => 0],
        ['id' => $cat1Id, 'sort_order' => 1],
        ['id' => $cat2Id, 'sort_order' => 2],
    ],
]);
test('reorder categories returns 200', $reorder['status'] === 200, "got {$reorder['status']}: " . ($reorder['body']['message'] ?? ''));

// Verify reorder — check relative ordering of the 3 test categories
$catList = request("GET", "{$base}/restaurants/{$slug}/categories?per_page=100");
$catListData = $catList['body']['data'] ?? [];
$reorderedIds = array_map(fn($c) => $c['id'], $catListData);
$posCat3 = array_search($cat3Id, $reorderedIds);
$posCat1 = array_search($cat1Id, $reorderedIds);
$posCat2 = array_search($cat2Id, $reorderedIds);
test('reorder: cat3 before cat1', $posCat3 !== false && $posCat1 !== false && $posCat3 < $posCat1);
test('reorder: cat1 before cat2', $posCat1 !== false && $posCat2 !== false && $posCat1 < $posCat2);

echo "\n";

// ==============================
// PRODUCT MANAGEMENT
// ==============================
echo "--- PRODUCT MANAGEMENT ---\n";

// Create products
$prod1 = request('POST', "{$base}/restaurants/{$slug}/products", [
    'category_id' => $cat1Id,
    'name' => 'Bruschetta',
    'slug' => 'bruschetta-e2e-' . uniqid(),
    'description' => 'Toasted bread with tomatoes',
    'price' => 8.99,
    'discount_price' => 7.49,
    'cost_price' => 3.50,
    'sku' => 'BRU-001',
    'is_available' => true,
    'is_featured' => true,
    'prep_time_minutes' => 10,
    'position' => 0,
    'calories' => 250,
    'tags' => 'vegetarian,starter',
]);
test('create product returns 201', $prod1['status'] === 201, "got {$prod1['status']}: " . json_encode($prod1['body']));
$prod1Slug = $prod1['body']['data']['slug'] ?? null;
$prod1Data = $prod1['body']['data'] ?? [];

// Verify product resource fields
test('product has id', isset($prod1Data['id']));
test('product has name', isset($prod1Data['name']));
test('product has slug', isset($prod1Data['slug']));
test('product has price', isset($prod1Data['price']));
test('product has discount_price', array_key_exists('discount_price', $prod1Data));
test('product discount_price is 7.49', ($prod1Data['discount_price'] ?? '') === '7.49');
test('product has cost_price', array_key_exists('cost_price', $prod1Data));
test('product has sku', isset($prod1Data['sku']));
test('product has is_available', array_key_exists('is_available', $prod1Data));
test('product has is_featured', array_key_exists('is_featured', $prod1Data));
test('product is_featured is true', ($prod1Data['is_featured'] ?? false) === true);
test('product has prep_time_minutes', array_key_exists('prep_time_minutes', $prod1Data));
test('product has position', array_key_exists('position', $prod1Data));
test('product has calories', array_key_exists('calories', $prod1Data));
test('product calories is 250', ($prod1Data['calories'] ?? null) === 250);
test('product has tags', array_key_exists('tags', $prod1Data));
test('product tags is vegetarian,starter', ($prod1Data['tags'] ?? '') === 'vegetarian,starter');
test('product has category', isset($prod1Data['category']));
test('product has images', array_key_exists('images', $prod1Data));
test('product has created_at', isset($prod1Data['created_at']));
test('product has updated_at', isset($prod1Data['updated_at']));

$prod2 = request('POST', "{$base}/restaurants/{$slug}/products", [
    'category_id' => $cat1Id,
    'name' => 'Calamari',
    'slug' => 'calamari-e2e-' . uniqid(),
    'price' => 12.99,
    'is_available' => true,
    'is_featured' => false,
    'position' => 1,
]);
test('create product 2 returns 201', $prod2['status'] === 201);
$prod2Slug = $prod2['body']['data']['slug'] ?? null;

// Update product
$updProd = request("PUT", "{$base}/restaurants/{$slug}/products/{$prod1Slug}", [
    'name' => 'Bruschetta Updated',
    'discount_price' => 6.99,
    'tags' => 'vegetarian,starter,italian',
]);
test('update product returns 200', $updProd['status'] === 200);
test('product name updated', ($updProd['body']['data']['name'] ?? '') === 'Bruschetta Updated');
test('product discount_price updated', ($updProd['body']['data']['discount_price'] ?? '') === '6.99');
test('product tags updated', ($updProd['body']['data']['tags'] ?? '') === 'vegetarian,starter,italian');

// DUPLICATE product
$dup = request("POST", "{$base}/restaurants/{$slug}/products/{$prod1Slug}/duplicate", []);
test('duplicate product returns 201', $dup['status'] === 201, "got {$dup['status']}: " . ($dup['body']['message'] ?? ''));
$dupData = $dup['body']['data'] ?? [];
test('duplicate has different slug', ($dupData['slug'] ?? '') !== $prod1Slug);
test('duplicate name has (Copy)', str_contains($dupData['name'] ?? '', '(Copy)'));
test('duplicate is_available is false', ($dupData['is_available'] ?? true) === false);
test('duplicate is_featured is false', ($dupData['is_featured'] ?? true) === false);
test('duplicate inherits price', ($dupData['price'] ?? '') === '8.99');
test('duplicate inherits discount_price', ($dupData['discount_price'] ?? '') === '6.99');
test('duplicate inherits calories', ($dupData['calories'] ?? null) === 250);
test('duplicate inherits tags', ($dupData['tags'] ?? '') === 'vegetarian,starter,italian');
$dupSlug = $dupData['slug'] ?? '';

// Toggle product availability
$toggleProd = request("PATCH", "{$base}/restaurants/{$slug}/products/{$prod1Slug}/status", [
    'is_available' => false,
]);
// If no status endpoint, use update
if ($toggleProd['status'] === 404 || $toggleProd['status'] === 405) {
    $toggleProd = request("PUT", "{$base}/restaurants/{$slug}/products/{$prod1Slug}", [
        'is_available' => false,
    ]);
}
test('toggle product availability', $toggleProd['status'] === 200);

// Toggle featured
$toggleFeat = request("PUT", "{$base}/restaurants/{$slug}/products/{$prod1Slug}", [
    'is_featured' => false,
]);
test('toggle product featured', $toggleFeat['status'] === 200);
test('product is_featured is now false', ($toggleFeat['body']['data']['is_featured'] ?? true) === false);

echo "\n";

// ==============================
// SEARCH & FILTERS
// ==============================
echo "--- SEARCH & FILTERS ---\n";

// Search by name
$search = request("GET", "{$base}/restaurants/{$slug}/products?search=Bruschetta");
test('search by name returns products', ($search['status'] === 200) && count($search['body']['data'] ?? []) > 0);

// Search by SKU
$searchSku = request("GET", "{$base}/restaurants/{$slug}/products?search=BRU-001");
test('search by SKU returns products', ($searchSku['status'] === 200) && count($searchSku['body']['data'] ?? []) > 0);

// Search by tags
$searchTags = request("GET", "{$base}/restaurants/{$slug}/products?search=vegetarian");
test('search by tags returns products', ($searchTags['status'] === 200) && count($searchTags['body']['data'] ?? []) > 0);

// Filter by category
$filterCat = request("GET", "{$base}/restaurants/{$slug}/products?category_id={$cat1Id}");
test('filter by category returns products', $filterCat['status'] === 200);
$allInCat = true;
foreach ($filterCat['body']['data'] ?? [] as $p) {
    if ($p['category_id'] != $cat1Id) { $allInCat = false; break; }
}
test('filter: all products in correct category', $allInCat);

// Filter by is_available
$filterAvail = request("GET", "{$base}/restaurants/{$slug}/products?is_available=1");
test('filter by availability returns 200', $filterAvail['status'] === 200);

$filterNotAvail = request("GET", "{$base}/restaurants/{$slug}/products?is_available=0");
test('filter unavailable returns 200', $filterNotAvail['status'] === 200);

// Filter by is_featured
$filterFeat = request("GET", "{$base}/restaurants/{$slug}/products?is_featured=1");
test('filter by featured returns 200', $filterFeat['status'] === 200);

// Sort: newest
$sortNewest = request("GET", "{$base}/restaurants/{$slug}/products?sort=newest");
test('sort newest returns 200', $sortNewest['status'] === 200);

// Sort: price_asc
$sortPriceAsc = request("GET", "{$base}/restaurants/{$slug}/products?sort=price_asc");
test('sort price_asc returns 200', $sortPriceAsc['status'] === 200);

// Sort: price_desc
$sortPriceDesc = request("GET", "{$base}/restaurants/{$slug}/products?sort=price_desc");
test('sort price_desc returns 200', $sortPriceDesc['status'] === 200);

// Sort: name_asc
$sortNameAsc = request("GET", "{$base}/restaurants/{$slug}/products?sort=name_asc");
test('sort name_asc returns 200', $sortNameAsc['status'] === 200);

// Sort: name_desc
$sortNameDesc = request("GET", "{$base}/restaurants/{$slug}/products?sort=name_desc");
test('sort name_desc returns 200', $sortNameDesc['status'] === 200);

echo "\n";

// ==============================
// CUSTOMER MENU
// ==============================
echo "--- CUSTOMER MENU ---\n";

// Restore product availability for customer tests
request("PUT", "{$base}/restaurants/{$slug}/products/{$prod1Slug}", ['is_available' => true]);

$pubMenu = request("GET", "{$base}/public/restaurants/{$slug}/menu", null, true);
test('public menu returns 200', $pubMenu['status'] === 200);
test('menu has categories', isset($pubMenu['body']['data']['categories']));
test('menu has products', isset($pubMenu['body']['data']['products']));

// Verify customer product has new fields
$pubProducts = $pubMenu['body']['data']['products'] ?? [];
$foundPubProd = null;
foreach ($pubProducts as $pp) {
    if ($pp['slug'] === $prod1Slug) { $foundPubProd = $pp; break; }
}
if ($foundPubProd) {
    test('customer product has discount_price', array_key_exists('discount_price', $foundPubProd));
    test('customer product has calories', array_key_exists('calories', $foundPubProd));
    test('customer product has tags', array_key_exists('tags', $foundPubProd));
    test('customer product has prep_time_minutes', array_key_exists('prep_time_minutes', $foundPubProd));
    test('customer product has is_featured', array_key_exists('is_featured', $foundPubProd));
    test('customer product NO cost_price', !array_key_exists('cost_price', $foundPubProd));
} else {
    test('find product in public menu', false, "product {$prod1Slug} not found");
}

// Verify unavailable products excluded
$unavailProd = request("PUT", "{$base}/restaurants/{$slug}/products/{$prod2Slug}", ['is_available' => false]);
test('set prod2 unavailable', $unavailProd['status'] === 200);

$pubMenu2 = request("GET", "{$base}/public/restaurants/{$slug}/menu", null, true);
$pubProds2 = $pubMenu2['body']['data']['products'] ?? [];
$found2 = false;
foreach ($pubProds2 as $pp) {
    if ($pp['slug'] === $prod2Slug) { $found2 = true; break; }
}
test('customer menu excludes unavailable products', !$found2);

// Public product endpoint
$pubProd = request("GET", "{$base}/public/restaurants/{$slug}/products/{$prod1Slug}", null, true);
test('public single product returns 200', $pubProd['status'] === 200);

echo "\n";

// ==============================
// DELETE & CLEANUP
// ==============================
echo "--- DELETE & CLEANUP ---\n";

// Delete duplicate
$delDup = request("DELETE", "{$base}/restaurants/{$slug}/products/{$dupSlug}");
test('delete duplicate returns 200', $delDup['status'] === 200);

// Delete products
$delProd1 = request("DELETE", "{$base}/restaurants/{$slug}/products/{$prod1Slug}");
test('delete product 1 returns 200', $delProd1['status'] === 200);

$delProd2 = request("DELETE", "{$base}/restaurants/{$slug}/products/{$prod2Slug}");
test('delete product 2 returns 200', $delProd2['status'] === 200);

// Deleted product should be gone (soft deleted)
$goneProd = request("GET", "{$base}/restaurants/{$slug}/products/{$prod1Slug}");
test('deleted product returns 404', $goneProd['status'] === 404);

// Delete categories
$delCat1 = request("DELETE", "{$base}/restaurants/{$slug}/categories/{$cat1Id}");
test('delete cat 1 returns 200', $delCat1['status'] === 200);

$delCat2 = request("DELETE", "{$base}/restaurants/{$slug}/categories/{$cat2Id}");
test('delete cat 2 returns 200', $delCat2['status'] === 200);

$delCat3 = request("DELETE", "{$base}/restaurants/{$slug}/categories/{$cat3Id}");
test('delete cat 3 returns 200', $delCat3['status'] === 200);

echo "\n";

// --- VALIDATION ERRORS ---
echo "--- VALIDATION ERRORS ---\n";

$noName = request("POST", "{$base}/restaurants/{$slug}/products", [
    'category_id' => 1,
    'slug' => 'test',
    'price' => 10,
]);
test('create product without name returns 422', $noName['status'] === 422);

$noPrice = request("POST", "{$base}/restaurants/{$slug}/products", [
    'category_id' => 1,
    'name' => 'Test',
    'slug' => 'test-no-price',
]);
test('create product without price returns 422', $noPrice['status'] === 422);

$noSlug = request("POST", "{$base}/restaurants/{$slug}/products", [
    'category_id' => 1,
    'name' => 'Test',
    'price' => 10,
]);
test('create product without slug returns 422', $noSlug['status'] === 422);

$badCat = request("POST", "{$base}/restaurants/{$slug}/products", [
    'category_id' => 99999,
    'name' => 'Test',
    'slug' => 'test-bad-cat',
    'price' => 10,
]);
test('create product with invalid category returns 422', $badCat['status'] === 422);

echo "\n";

// ==============================
// SUMMARY
// ==============================
echo "========================================\n";
$total = $pass + $fail;
echo "  RESULTS: {$pass}/{$total} passed" . ($fail > 0 ? ", {$fail} FAILED" : ' — ALL PASS') . "\n";
echo "========================================\n";

@unlink($cookieJar);
exit($fail > 0 ? 1 : 0);
