<?php

declare(strict_types=1);

namespace App\Services\Payments;

use InvalidArgumentException;

final class PaymentProviderManager
{
    /**
     * @var array<string, PaymentProviderInterface>
     */
    private array $providers = [];

    public function register(PaymentProviderInterface $provider): void
    {
        $this->providers[$provider->name()] = $provider;
    }

    public function driver(string $name): PaymentProviderInterface
    {
        if (! isset($this->providers[$name])) {
            throw new InvalidArgumentException('Unsupported payment provider: ' . $name);
        }

        return $this->providers[$name];
    }
}