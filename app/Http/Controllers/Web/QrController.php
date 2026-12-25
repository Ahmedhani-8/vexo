<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\DiningTable;
use Illuminate\Http\RedirectResponse;

final class QrController extends Controller
{
    public function show(string $token): RedirectResponse
    {
        $table = DiningTable::with('restaurant')
            ->where('qr_token', $token)
            ->where('is_active', true)
            ->first();

        if (! $table || ! $table->restaurant) {
            abort(404, 'Invalid or inactive QR code.');
        }

        $customerUrl = config('tablio.customer_app_url') ?: env('CUSTOMER_APP_URL');

        $isLocal = app()->environment(['local', 'testing'])
            && filter_var($customerUrl, FILTER_VALIDATE_URL)
            && in_array(parse_url((string) $customerUrl, PHP_URL_HOST), ['localhost', '127.0.0.1'], true);

        abort_unless(
            filled($customerUrl)
                && (str_starts_with((string) $customerUrl, 'https://') || $isLocal),
            503,
            'Customer application URL is not configured for HTTPS.'
        );

        return redirect()->away(rtrim((string) $customerUrl, '/')."/q/{$token}");
    }
}
