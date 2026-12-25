<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

final class HealthController extends Controller
{
    public function __invoke()
    {
        try {
            DB::connection()->getPdo();
            $storageWritable = is_writable(storage_path());
        } catch (Throwable $exception) {
            Log::critical('Production health check failed.', ['exception' => $exception]);

            return response()->json(['status' => 'down'], 503);
        }

        if (! $storageWritable) {
            Log::critical('Production health check found a non-writable storage directory.');

            return response()->json(['status' => 'down'], 503);
        }

        return response()->json([
            'status' => 'up',
            'application' => config('app.name'),
            'environment' => app()->environment(),
        ]);
    }
}
