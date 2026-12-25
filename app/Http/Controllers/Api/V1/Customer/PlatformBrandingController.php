<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;

final class PlatformBrandingController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = PlatformSetting::whereIn('key', ['platform_name', 'platform_logo_url'])
            ->pluck('value', 'key')
            ->toArray();

        $platformName = $settings['platform_name'] ?? 'Prestige';
        if (in_array(strtolower($platformName), ['vexo', 'tablio'], true)) {
            $platformName = 'Prestige';
        }

        return ApiResponse::success([
            'platform_name' => $platformName,
            'platform_logo_url' => $settings['platform_logo_url'] ?? null,
        ], 'Platform branding retrieved.');
    }
}
