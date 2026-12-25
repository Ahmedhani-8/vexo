<?php

declare(strict_types=1);

namespace App\Services\Customer;

use App\Models\DiningTable;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\RestaurantOffer;
use App\Models\LateNightDeal;
use App\Models\User;
use App\Repositories\Contracts\ProductRepositoryInterface;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

final class CartService
{
    public function __construct(
        private readonly ProductRepositoryInterface $products,
        private readonly RestaurantContextResolver $resolver,
    ) {}

    public function preview(Restaurant $restaurant, array $items): array
    {
        return $this->buildPreview($restaurant, $items, null, null);
    }

    public function checkoutPreview(Restaurant $restaurant, string $phone, string $tableToken, array $items, ?string $orderType = null, ?int $deliveryZoneId = null): array
    {
        if ($orderType === Order::TYPE_TAKEAWAY) {
            return $this->buildPreview($restaurant, $items, $phone, null, null, $orderType);
        }

        if ($orderType === Order::TYPE_DELIVERY) {
            return $this->buildPreview($restaurant, $items, $phone, null, null, $orderType, $deliveryZoneId);
        }

        $table = $this->resolver->resolveByToken($tableToken);

        abort_unless($table !== null && $table->restaurant_id === $restaurant->id, 404, 'Invalid QR token.');

        return $this->buildPreview($restaurant, $items, $phone, $tableToken, $table);
    }

    private function buildPreview(Restaurant $restaurant, array $items, ?string $phone, ?string $tableToken, ?DiningTable $table = null, ?string $orderType = null, ?int $deliveryZoneId = null): array
    {
        $normalizedItems = [];
        $subtotalCents = 0;

        foreach ($items as $item) {
            if (Arr::get($item, 'late_night_deal_id')) {
                $deal = LateNightDeal::query()->with(['product.category', 'product.images', 'restaurant.settings'])
                    ->where('restaurant_id', $restaurant->id)->find((int) Arr::get($item, 'late_night_deal_id'));
                if (! $deal?->isEligible(now())) {
                    throw ValidationException::withMessages(['items' => ['One or more Late Night Deals are unavailable.']]);
                }
                $quantity = (int) Arr::get($item, 'quantity', 0);
                if ($quantity < 1 || $quantity > $deal->remaining_quantity) {
                    throw ValidationException::withMessages(['items' => ['The requested Late Night Deal quantity is unavailable.']]);
                }
                $unitPriceCents = $this->toCents($deal->discountedPrice());
                $lineTotalCents = $unitPriceCents * $quantity;
                $subtotalCents += $lineTotalCents;
                $normalizedItems[] = [
                    'product_id' => $deal->product_id, 'late_night_deal_id' => $deal->id,
                    'product_name' => $deal->product->name, 'unit_price' => $this->fromCents($unitPriceCents),
                    'original_price' => $deal->product->price, 'discount_percentage' => $deal->discount_percentage,
                    'quantity' => $quantity, 'line_total' => $this->fromCents($lineTotalCents),
                    'notes' => Arr::get($item, 'notes'), 'product' => $deal->product,
                ];
                continue;
            }
            if (Arr::get($item, 'offer_id')) {
                $offer = RestaurantOffer::query()->with(['items.product.category', 'items.product.images'])
                    ->where('restaurant_id', $restaurant->id)->find((int) Arr::get($item, 'offer_id'));
                if (! $offer?->isCurrentlyEligible()) {
                    throw ValidationException::withMessages(['items' => ['One or more offers are unavailable.']]);
                }
                $quantity = (int) Arr::get($item, 'quantity', 0);
                if ($quantity < 1) throw ValidationException::withMessages(['items' => ['Item quantity must be at least 1.']]);
                $unitPriceCents = $this->toCents($offer->offer_price);
                $lineTotalCents = $unitPriceCents * $quantity;
                $subtotalCents += $lineTotalCents;
                $normalizedItems[] = ['product_id'=>null,'restaurant_offer_id'=>$offer->id,'product_name'=>$offer->name,'offer_name'=>$offer->name,'offer_items'=>$offer->items->map(fn($i)=>['product_id'=>$i->product_id,'product_name'=>$i->product->name,'unit_price'=>(string)$i->product->price,'quantity'=>$i->quantity])->all(),'unit_price'=>$this->fromCents($unitPriceCents),'quantity'=>$quantity,'line_total'=>$this->fromCents($lineTotalCents),'notes'=>Arr::get($item,'notes')];
                continue;
            }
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
            'currency' => 'ILS',
            'timezone' => $restaurant->timezone ?? 'UTC',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
            'enable_waiter_call' => false,
            'enable_bill_request' => false,
            'enable_takeaway' => false,
            'enable_delivery' => false,
            'enable_surprise_me' => false,
            'enable_vexo_buddy' => false,
        ]);

        $taxCents = (int) round($subtotalCents * ((float) $settings->tax_rate / 100));
        $serviceChargeCents = (int) round($subtotalCents * ((float) $settings->service_charge_rate / 100));
        $deliveryFeeCents = 0;
        $estimatedDeliveryMinutes = null;

        if ($orderType === Order::TYPE_DELIVERY) {
            $deliveryUserId = User::role('delivery')
                ->where('status', 'active')
                ->where('delivery_delivery_enabled', true)
                ->orderBy('id')
                ->value('id');
            $zone = \App\Models\DeliveryZone::query()
                ->where('delivery_user_id', $deliveryUserId)
                ->where('is_active', true)
                ->find($deliveryZoneId);

            if ($zone === null) {
                throw ValidationException::withMessages([
                    'delivery_zone_id' => ['Selected delivery zone is invalid or unavailable.'],
                ]);
            }

            $minimumCents = max(
                $this->toCents((string) $zone->minimum_order_amount),
                $this->toCents((string) $settings->minimum_delivery_order),
            );

            if ($subtotalCents < $minimumCents) {
                throw ValidationException::withMessages([
                    'delivery_zone_id' => [
                        'A minimum order of '.$this->fromCents($minimumCents).' is required for this delivery zone.',
                    ],
                ]);
            }

            $deliveryFeeCents = $this->toCents((string) $zone->fee);
            $estimatedDeliveryMinutes = $zone->estimated_minutes
                ?? ($settings->estimated_delivery_time !== null ? (int) $settings->estimated_delivery_time : null);
        }

        $totalCents = $subtotalCents + $taxCents + $serviceChargeCents + $deliveryFeeCents;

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
                'delivery_fee' => $this->fromCents($deliveryFeeCents),
                'estimated_delivery_minutes' => $estimatedDeliveryMinutes,
                'total' => $this->fromCents($totalCents),
                'currency' => $settings->currency,
            ],
        ];
    }

    private function isLateNightOnly(array $items): bool
    {
        return $items !== [] && collect($items)->every(
            static fn (array $item): bool => ! empty($item['late_night_deal_id'])
        );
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
