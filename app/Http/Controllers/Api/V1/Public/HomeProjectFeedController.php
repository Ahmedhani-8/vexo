<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Restaurant\ProductResource;
use App\Models\DeliveryZone;
use App\Models\Product;
use App\Models\Restaurant;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class HomeProjectFeedController extends Controller
{
    public function feed(Request $request): JsonResponse
    {
        $products = $this->availableProductsQuery()
            ->with(['restaurant:id,name,slug,city,logo_path', 'images'])
            ->limit(min(max($request->integer('limit', 24), 1), 60))
            ->get();

        return ApiResponse::success(
            ProductResource::collection($products)->resolve($request),
            'Home project products retrieved.'
        );
    }

    public function projects(Request $request): JsonResponse
    {
        $projects = Restaurant::query()
            ->homeProjects()
            ->where('is_active', true)
            ->whereHas('products', fn (Builder $query) => $this->applyAvailableProductFilters($query))
            ->with([
                'settings',
                'deliveryZones' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            ])
            ->withCount(['products' => fn (Builder $query) => $this->applyAvailableProductFilters($query)])
            ->with(['products' => function ($query) {
                $this->applyAvailableProductFilters($query);
                $query->with('images')->orderBy('position')->latest('id')->limit(6);
            }])
            ->orderBy('name')
            ->get()
            ->map(fn (Restaurant $project) => $this->projectPayload($project, includeProducts: true));

        if ($request->boolean('with_delivery_zones', true)) {
            $deliveryUser = $this->eligibleDeliveryUser();
            if ($deliveryUser !== null) {
                $driverZones = $deliveryUser->deliveryZones()
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get();

                $projects = $projects->map(function (array $project) use ($driverZones) {
                    $project['delivery_zones'] = $this->mergeZones($project['delivery_zones'], $driverZones);

                    return $project;
                });
            }
        }

        return ApiResponse::success($projects->values()->all(), 'Home projects retrieved.');
    }

    public function showProject(Request $request, string $slug): JsonResponse
    {
        $project = Restaurant::query()
            ->homeProjects()
            ->where('is_active', true)
            ->where('slug', $slug)
            ->with([
                'settings',
                'deliveryZones' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            ])
            ->first();

        if ($project === null) {
            return ApiResponse::error('المشروع المنزلي غير موجود أو غير متاح حالياً.', 404);
        }

        $products = $this->availableProductsQuery()
            ->where('restaurant_id', $project->id)
            ->with('images')
            ->get();

        if ($products->isEmpty()) {
            return ApiResponse::error('لا توجد منتجات متاحة في هذا المشروع حالياً.', 404);
        }

        $project->setRelation('products', $products);
        $project->setAttribute('products_count', $products->count());

        $payload = $this->projectPayload($project, includeProducts: true);

        $deliveryUser = $this->eligibleDeliveryUser();
        if ($deliveryUser !== null) {
            $payload['delivery_zones'] = $this->mergeZones(
                $payload['delivery_zones'],
                $deliveryUser->deliveryZones()->where('is_active', true)->orderBy('name')->get()
            );
        }

        return ApiResponse::success($payload, 'Home project retrieved.');
    }

    private function availableProductsQuery(): Builder
    {
        return Product::query()
            ->whereHas('restaurant', function (Builder $query) {
                $query->homeProjects()->where('is_active', true);
            })
            ->with('images')
            ->where(fn (Builder $query) => $this->applyAvailableProductFilters($query))
            ->orderBy('position')
            ->latest('id');
    }

    private function applyAvailableProductFilters(Builder $query): Builder
    {
        return $query->where('is_available', true)
            ->where(function (Builder $stockQuery) {
                $stockQuery->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0);
            });
    }

    private function eligibleDeliveryUser(): ?User
    {
        return User::role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->first();
    }

    /**
     * @param  array<int, array<string, mixed>>  $projectZones
     * @return array<int, array<string, mixed>>
     */
    private function mergeZones(array $projectZones, $driverZones): array
    {
        return collect($projectZones)
            ->concat($driverZones->map(fn (DeliveryZone $zone) => $this->zonePayload($zone)))
            ->unique('id')
            ->values()
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function projectPayload(Restaurant $project, bool $includeProducts = false): array
    {
        $settings = $project->settings;

        $payload = [
            'id' => $project->id,
            'name' => $project->name,
            'slug' => $project->slug,
            'description' => $project->description,
            'phone' => $project->phone,
            'city' => $project->city,
            'address' => $project->address,
            'logo_url' => $project->logo_url,
            'products_count' => (int) ($project->products_count ?? $project->products->count()),
            'accept_orders' => $settings?->accept_orders ?? true,
            'enable_delivery' => $settings?->enable_delivery ?? true,
            'minimum_delivery_order' => $settings?->minimum_delivery_order !== null
                ? (float) $settings->minimum_delivery_order
                : 0.0,
            'estimated_delivery_time' => $settings?->estimated_delivery_time,
            'payment_methods' => $this->projectPaymentMethods($project),
            'payment_options' => [
                'cash_on_delivery' => $settings?->delivery_payment_cash_enabled ?? true,
                'manual_payment' => $settings?->delivery_payment_online_enabled ?? true,
            ],
            'delivery_zones' => $project->relationLoaded('deliveryZones')
                ? $project->deliveryZones->map(fn (DeliveryZone $zone) => $this->zonePayload($zone))->values()->all()
                : [],
        ];

        if ($includeProducts) {
            $payload['products'] = $project->relationLoaded('products')
                ? ProductResource::collection($project->products)->resolve(request())
                : [];
        }

        return $payload;
    }

    /**
     * @return array<int, array{key: string, label: string, number: string|null}>
     */
    private function projectPaymentMethods(Restaurant $project): array
    {
        $settings = $project->settings;

        $methods = [
            ['key' => 'bank_palestine', 'label' => 'بنك فلسطين', 'number' => $settings?->payment_bank_palestine, 'enabled' => $settings?->payment_bank_palestine_enabled],
            ['key' => 'palpay', 'label' => 'بال بي', 'number' => $settings?->payment_palpay, 'enabled' => $settings?->payment_palpay_enabled],
            ['key' => 'jawwal_pay', 'label' => 'جوال بي', 'number' => $settings?->payment_jawwal_pay, 'enabled' => $settings?->payment_jawwal_pay_enabled],
        ];

        $enabled = collect($methods)
            ->filter(fn (array $method) => (bool) $method['enabled'] && filled($method['number']))
            ->map(fn (array $method) => [
                'key' => $method['key'],
                'label' => $method['label'],
                'number' => $method['number'],
            ])
            ->values()
            ->all();

        if ($enabled === [] && filled($settings?->payment_phone)) {
            return [[
                'key' => 'payment_phone',
                'label' => 'رقم الدفع',
                'number' => $settings->payment_phone,
            ]];
        }

        if ($enabled === [] && filled($project->phone)) {
            return [[
                'key' => 'project_phone',
                'label' => 'رقم المشروع',
                'number' => $project->phone,
            ]];
        }

        return $enabled;
    }

    /**
     * @return array<string, mixed>
     */
    private function zonePayload(DeliveryZone $zone): array
    {
        return [
            'id' => $zone->id,
            'name' => $zone->name,
            'fee' => (float) $zone->fee,
            'minimum_order_amount' => (float) $zone->minimum_order_amount,
            'estimated_minutes' => $zone->estimated_minutes,
        ];
    }
}
