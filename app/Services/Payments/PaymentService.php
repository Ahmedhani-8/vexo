<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use App\Repositories\Contracts\PaymentRepositoryInterface;

final class PaymentService
{
    public function __construct(
        private readonly PaymentProviderManager $manager,
        private readonly PaymentRepositoryInterface $payments,
    ) {
    }

    public function initialize(Order $order, string $provider = 'mock', array $payload = []): Payment
    {
        try {
            $providerDriver = $this->manager->driver($provider);
        } catch (\InvalidArgumentException) {
            abort(422, 'Unsupported payment provider: ' . $provider);
        }

        $providerResponse = $providerDriver->initialize($order, $payload);

        return $this->payments->create([
            'restaurant_id' => $order->restaurant_id,
            'order_id' => $order->id,
            'provider' => $providerDriver->name(),
            'provider_reference' => $providerResponse['reference'] ?? null,
            'amount' => $order->total,
            'currency' => $order->restaurant->currency,
            'status' => Payment::STATUS_PENDING,
            'raw_response_json' => $providerResponse,
        ]);
    }

    public function confirm(Payment $payment, array $payload = []): Payment
    {
        $reference = $payload['reference'] ?? $payment->provider_reference ?? (string) $payment->id;

        try {
            $providerResponse = $this->manager->driver($payment->provider)->confirm(
                (string) $reference,
                $payload
            );
        } catch (\InvalidArgumentException) {
            abort(422, 'Payment provider unavailable: ' . $payment->provider);
        }

        $status = ($providerResponse['status'] ?? Payment::STATUS_FAILED) === Payment::STATUS_PAID
            ? Payment::STATUS_PAID
            : Payment::STATUS_FAILED;

        $payment = $this->payments->update($payment, [
            'status' => $status,
            'paid_at' => $status === Payment::STATUS_PAID ? now() : null,
            'raw_response_json' => $providerResponse,
        ]);

        if ($status === Payment::STATUS_PAID) {
            $payment->order->forceFill([
                'payment_status' => Order::PAYMENT_STATUS_PAID,
            ])->save();
        }

        return $payment->refresh()->load('order');
    }

    public function confirmOrderPayment(Order $order, string $provider, array $payload = []): Payment
    {
        $payment = $this->payments->findForOrder($order, $provider);

        abort_unless($payment !== null, 404, 'Payment not found.');

        return $this->confirm($payment->loadMissing('order'), $payload);
    }
}