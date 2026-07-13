<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Customer\ConfirmPaymentRequest;
use App\Http\Requests\Api\V1\Customer\InitializePaymentRequest;
use App\Http\Resources\Api\V1\Order\PaymentResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;
use App\Services\Payments\PaymentService;
use App\Support\Api\ApiResponse;

final class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments)
    {
    }

    public function initialize(InitializePaymentRequest $request, Restaurant $restaurant, Order $order, string $provider)
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404, 'Order not found.');

        if ($order->isPaid()) {
            return ApiResponse::error('Order is already paid.', 409);
        }

        $payment = $this->payments->initialize($order->loadMissing('restaurant'), $provider, $request->validated());

        return ApiResponse::success(
            PaymentResource::make($payment->load('order')),
            'Payment initialized.',
            201
        );
    }

    public function confirm(ConfirmPaymentRequest $request, Restaurant $restaurant, Order $order, string $provider)
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404, 'Order not found.');

        $payment = $this->payments->confirmOrderPayment($order->loadMissing('restaurant'), $provider, $request->validated());

        if ($payment->status !== Payment::STATUS_PAID) {
            return ApiResponse::error('Payment failed.', 422);
        }

        return ApiResponse::success(
            PaymentResource::make($payment),
            'Payment confirmed.'
        );
    }
}

