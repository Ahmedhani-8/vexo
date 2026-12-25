<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SettingsController extends Controller
{
    public function __construct(private readonly MediaStorage $mediaStorage) {}

    public function index(): JsonResponse
    {
        $settings = PlatformSetting::all()->map(function (PlatformSetting $s): array {
            return [
                'id' => $s->id,
                'key' => $s->key,
                'value' => $s->value,
                'type' => $s->type,
                'group' => $s->group,
                'label' => str($s->key)->replace('_', ' ')->title()->toString(),
                'description' => null,
            ];
        })->values();

        return ApiResponse::success($settings, 'Settings retrieved.');
    }

    public function update(Request $request): JsonResponse
    {
        $settings = $request->input('settings');

        if (! is_array($settings)) {
            return ApiResponse::error('Settings must be an array.', 422);
        }

        $groupMap = [
            'platform_name' => 'general',
            'platform_email' => 'general',
            'support_email' => 'general',
            'currency' => 'general',
            'timezone' => 'general',
            'maintenance_mode' => 'general',
            'smtp_host' => 'smtp',
            'smtp_port' => 'smtp',
            'smtp_username' => 'smtp',
            'smtp_password' => 'smtp',
            'smtp_encryption' => 'smtp',
            'smtp_from_address' => 'smtp',
            'storage_driver' => 'storage',
            'storage_bucket' => 'storage',
            'storage_region' => 'storage',
            'stripe_key' => 'stripe',
            'stripe_secret' => 'stripe',
            'stripe_webhook_secret' => 'stripe',
            'stripe_mode' => 'stripe',
            'paypal_client_id' => 'paypal',
            'paypal_secret' => 'paypal',
            'paypal_mode' => 'paypal',
        ];

        $typeMap = [
            'platform_name' => 'text',
            'platform_email' => 'email',
            'support_email' => 'email',
            'currency' => 'text',
            'timezone' => 'text',
            'maintenance_mode' => 'boolean',
            'smtp_port' => 'number',
            'stripe_mode' => 'text',
            'paypal_mode' => 'text',
        ];

        foreach ($settings as $key => $value) {
            if (! is_string($key)) {
                continue;
            }

            $existing = PlatformSetting::where('key', $key)->first();

            if ($existing) {
                $existing->update(['value' => $value]);
            } else {
                PlatformSetting::create([
                    'key' => $key,
                    'value' => $value,
                    'type' => $typeMap[$key] ?? 'text',
                    'group' => $groupMap[$key] ?? 'general',
                ]);
            }
        }

        return ApiResponse::success(
            PlatformSetting::all()->map(function (PlatformSetting $s): array {
                return [
                    'id' => $s->id,
                    'key' => $s->key,
                    'value' => $s->value,
                    'type' => $s->type,
                    'group' => $s->group,
                    'label' => str($s->key)->replace('_', ' ')->title()->toString(),
                    'description' => null,
                ];
            })->values(),
            'Settings updated.'
        );
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate([
            'logo' => ['required', 'file', 'image', 'mimes:png,jpg,jpeg,svg', 'max:2048'],
        ]);

        $existingPath = PlatformSetting::where('key', 'platform_logo_path')->value('value');
        if ($existingPath) {
            $this->mediaStorage->delete($existingPath);
        }

        $path = $this->mediaStorage->storePlatformLogo($request->file('logo'));

        PlatformSetting::updateOrCreate(
            ['key' => 'platform_logo_path'],
            ['value' => $path, 'type' => 'text', 'group' => 'general']
        );

        PlatformSetting::updateOrCreate(
            ['key' => 'platform_logo_url'],
            ['value' => asset('storage/'.$path), 'type' => 'text', 'group' => 'general']
        );

        return ApiResponse::success(
            ['logo_url' => asset('storage/'.$path), 'logo_path' => $path],
            'Logo uploaded.'
        );
    }

    public function destroyLogo(): JsonResponse
    {
        $path = PlatformSetting::where('key', 'platform_logo_path')->value('value');
        if ($path) {
            $this->mediaStorage->delete($path);
        }

        PlatformSetting::where('key', 'platform_logo_path')->delete();
        PlatformSetting::where('key', 'platform_logo_url')->delete();

        return ApiResponse::success(null, 'Logo removed.');
    }
}
