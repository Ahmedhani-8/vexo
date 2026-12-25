<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\PlatformSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        $setting = PlatformSetting::where('key', 'maintenance_mode')->first();

        if ($setting && $setting->value === 'true') {
            return response()->json([
                'message' => 'Platform is currently under maintenance. Please try again later.',
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        return $next($request);
    }
}
