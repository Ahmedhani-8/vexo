<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Restaurant\DeliveryZoneResource;
use App\Models\DeliveryZone;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class SettingsController extends Controller
{
    public function show(Request $request)
    {
        $user = $this->deliveryUser($request);

        return ApiResponse::success([
            'enable_takeaway' => (bool) $user->delivery_takeaway_enabled,
            'enable_delivery' => (bool) $user->delivery_delivery_enabled,
            'payment_methods' => $this->paymentMethods($user),
            'payment_bank_palestine' => $user->payment_bank_palestine,
            'payment_palpay' => $user->payment_palpay,
            'payment_jawwal_pay' => $user->payment_jawwal_pay,
            'payment_bank_palestine_enabled' => (bool) $user->payment_bank_palestine_enabled,
            'payment_palpay_enabled' => (bool) $user->payment_palpay_enabled,
            'payment_jawwal_pay_enabled' => (bool) $user->payment_jawwal_pay_enabled,
            'zones' => DeliveryZoneResource::collection(
                $user->deliveryZones()->orderBy('name')->get()
            ),
        ], 'Delivery settings retrieved.');
    }

    public function update(Request $request)
    {
        $user = $this->deliveryUser($request);
        $validated = $request->validate([
            'enable_takeaway' => ['sometimes', 'boolean'],
            'enable_delivery' => ['sometimes', 'boolean'],
            'payment_bank_palestine' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_palpay' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_jawwal_pay' => ['sometimes', 'nullable', 'string', 'min:7', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'payment_bank_palestine_enabled' => ['sometimes', 'boolean'],
            'payment_palpay_enabled' => ['sometimes', 'boolean'],
            'payment_jawwal_pay_enabled' => ['sometimes', 'boolean'],
        ]);
        $merged = array_merge($user->only([
            'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
        ]), $validated);
        $paymentFieldsTouched = collect(array_keys($validated))->intersect([
            'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
            'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
        ])->isNotEmpty();
        if ($paymentFieldsTouched && ! collect(['payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled'])
            ->contains(fn (string $key): bool => (bool) ($merged[$key] ?? false))) {
            return ApiResponse::error('At least one payment number must be enabled.', 422, ['payment_methods' => ['Enable at least one payment number.']]);
        }
        $user->update($validated);

        return $this->show($request);
    }

    public function storeZone(Request $request)
    {
        $user = $this->deliveryUser($request);
        $zone = $user->deliveryZones()->create($this->validateZone($request));

        return ApiResponse::success(DeliveryZoneResource::make($zone), 'Delivery zone created.', 201);
    }

    public function updateZone(Request $request, DeliveryZone $deliveryZone)
    {
        $user = $this->deliveryUser($request);
        abort_unless($deliveryZone->delivery_user_id === $user->id, 404);
        $deliveryZone->update($this->validateZone($request, true));

        return ApiResponse::success(DeliveryZoneResource::make($deliveryZone->refresh()), 'Delivery zone updated.');
    }

    public function destroyZone(Request $request, DeliveryZone $deliveryZone)
    {
        $user = $this->deliveryUser($request);
        abort_unless($deliveryZone->delivery_user_id === $user->id, 404);
        $deliveryZone->delete();

        return ApiResponse::success(null, 'Delivery zone deleted.');
    }

    private function deliveryUser(Request $request)
    {
        $user = $request->user();
        abort_unless($user?->hasRole('delivery'), 403);

        return $user;
    }

    private function validateZone(Request $request, bool $partial = false): array
    {
        return $request->validate([
            'name' => [$partial ? 'sometimes' : 'required', 'string', 'max:120'],
            'fee' => [$partial ? 'sometimes' : 'required', 'numeric', 'min:0'],
            'minimum_order_amount' => [$partial ? 'sometimes' : 'required', 'numeric', 'min:0'],
            'estimated_minutes' => ['nullable', 'integer', 'min:1', 'max:1440'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function paymentMethods($user): array
    {
        return collect([
            ['key' => 'bank_palestine', 'label' => 'بنك فلسطين', 'number' => $user->payment_bank_palestine, 'enabled' => $user->payment_bank_palestine_enabled],
            ['key' => 'palpay', 'label' => 'بال بي', 'number' => $user->payment_palpay, 'enabled' => $user->payment_palpay_enabled],
            ['key' => 'jawwal_pay', 'label' => 'جوال بي', 'number' => $user->payment_jawwal_pay, 'enabled' => $user->payment_jawwal_pay_enabled],
        ])->filter(fn (array $method): bool => (bool) $method['enabled'] && filled($method['number']))->values()->all();
    }
}
