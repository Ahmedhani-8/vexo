<?php

declare(strict_types=1);

namespace App\Services\Customer;

use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Restaurant;
use App\Repositories\Contracts\ProductRepositoryInterface;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

final class CartService
{
    public function __construct(
        private readonly ProductRepositoryInterface $products,
        private readonly RestaurantContextResolver $resolver,
    ) {
    }

    public function preview(Restaurant $restaurant, array $items): array
    {
        return $this->buildPreview($restaurant, $items, null, null);
    }

    public function checkoutPreview(Restaurant $restaurant, string $phone, string $tableToken, array $items): array
    {
        $table = $this->resolver->resolveByToken($tableToken);

        abort_unless($table !== null && $table->restaurant_id === $restaurant->id, 404, 'Invalid QR token.');

        return $this->buildPreview($restaurant, $items, $phone, $tableToken, $table);
    }

    private function buildPreview(Restaurant $restaurant, array $items, ?string $phone, ?string $tableToken, ?DiningTable $table = null): array
    {
        $normalizedItems = [];
        $subtotalCents = 0;

        foreach ($items as $item) {
            $product = $this->products->findForRestaurant($restaurant, (int) Arr::get($item, 'product_id'));

            if ($product === null || ! $product->is_available) {
                throw ValidationException::withMessages([
                    'items' => ['One or more products are unavailable.'],
                ]);
            }

            $quantity = (int) Arr::get($item, 'quantity', 0);
            if ($quantity < 1) {
                throw ValidationException::withMessages([
                    'items' => ['Item quantity must be at least 1.'],
                ]);
            }

            $unitPriceCents = $this->toCents($product->price);
            $lineTotalCents = $unitPriceCents * $quantity;
            $subtotalCents += $lineTotalCents;

            $normalizedItems[] = [
                'product_id' => $product->id,
                'product_name' => $product->name,
                'unit_price' => $this->fromCents($unitPriceCents),
                'quantity' => $quantity,
                'line_total' => $this->fromCents($lineTotalCents),
                'notes' => Arr::get($item, 'notes'),
                'product' => $product->loadMissing('images'),
            ];
        }

        $settings = $restaurant->settings ?: $restaurant->settings()->create([
            'locale' => $restaurant->default_locale ?? 'en',
            'currency' => $restaurant->currency ?? 'USD',
            'timezone' => $restaurant->timezone ?? 'UTC',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
        ]);

        $taxCents = (int) round($subtotalCents * ((float) $settings->tax_rate / 100));
        $serviceChargeCents = (int) round($subtotalCents * ((float) $settings->service_charge_rate / 100));
        $totalCents = $subtotalCents + $taxCents + $serviceChargeCents;

        return [
            'restaurant' => $restaurant->load('settings'),
            'table_token' => $tableToken,
            'table' => $table,
            'phone' => $phone,
            'items' => $normalizedItems,
            'summary' => [
                'subtotal' => $this->fromCents($subtotalCents),
                'tax' => $this->fromCents($taxCents),
                'service_charge' => $this->fromCents($serviceChargeCents),
                'total' => $this->fromCents($totalCents),
                'currency' => $settings->currency,
            ],
        ];
    }

    private function toCents(float|string $amount): int
    {
        return (int) round(((float) $amount) * 100);
    }

    private function fromCents(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }
}