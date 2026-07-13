<?php

declare(strict_types=1);

namespace App\Providers;

use App\Services\Payments\MockPaymentProvider;
use App\Services\Payments\PaymentProviderManager;
use App\Support\Qr\QrCodeWriter;
use App\Support\Qr\QrTokenGenerator;
use App\Support\Storage\MediaStorage;
use Illuminate\Support\ServiceProvider;

final class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(PaymentProviderManager::class, function (): PaymentProviderManager {
            $manager = new PaymentProviderManager();
            $manager->register(new MockPaymentProvider());

            return $manager;
        });

        $this->app->singleton(QrTokenGenerator::class);
        $this->app->singleton(QrCodeWriter::class);
        $this->app->singleton(MediaStorage::class);
    }

    public function boot(): void
    {
        // Keep global boot logic minimal and framework-safe.
    }
}
