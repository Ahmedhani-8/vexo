<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Customer\ConfirmPaymentRequest;
use App\Http\Requests\Api\V1\Customer\InitializePaymentRequest;
use App\Http\Requests\Api\V1\Customer\SubmitManualPaymentRequest;
use App\Http\Resources\Api\V1\Order\PaymentResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Restaurant;
use App\Services\Payments\PaymentService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments) {}

    public function initialize(InitializePaymentRequest $request, Restaurant $restaurant, Order $order, string $provider)
    {
        $this->authorizeOrderAccess($request, $restaurant, $order);

        if ($order->order_status === Order::STATUS_CANCELLED) {
            return ApiResponse::error('Cannot initialize payment for a cancelled order.', 409);
        }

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
        $this->authorizeOrderAccess($request, $restaurant, $order);

        if ($order->order_status === Order::STATUS_CANCELLED) {
            return ApiResponse::error('Cannot confirm payment for a cancelled order.', 409);
        }

        if ($order->isPaid()) {
            return ApiResponse::error('Order is already paid.', 409);
        }

        $payment = $this->payments->confirmOrderPayment($order->loadMissing('restaurant'), $provider, $request->validated());

        if ($payment->status !== Payment::STATUS_PAID) {
            return ApiResponse::error('Payment failed.', 422);
        }

        return ApiResponse::success(
            PaymentResource::make($payment),
            'Payment confirmed.'
        );
    }

    public function submitManual(SubmitManualPaymentRequest $request, Restaurant $restaurant, Order $order)
    {
        $this->authorizeOrderAccess($request, $restaurant, $order);

        if ($order->isPaid()) {
            return ApiResponse::error('Order is already paid.', 409);
        }

        $data = $request->validated();
        $receiptPath = $request->hasFile('receipt')
            ? $request->file('receipt')->store('payment-receipts', 'local')
            : null;

        $order->update([
            'payment_method' => $data['payment_method'],
        ]);

        $payment = Payment::query()->updateOrCreate(
            ['order_id' => $order->id, 'provider' => 'manual_transfer'],
            [
                'restaurant_id' => $restaurant->id,
                'amount' => $order->total,
                'currency' => $restaurant->currency,
                'status' => Payment::STATUS_PENDING,
                'raw_response_json' => [
                    'payment_method' => $data['payment_method'],
                    'account_name' => $data['account_name'] ?? null,
                    'payment_phone' => $data['payment_phone'] ?? null,
                    'receipt_path' => $receiptPath,
                ],
            ]
        );

        return ApiResponse::success(
            PaymentResource::make($payment->load('order')),
            'Payment details submitted for restaurant confirmation.',
            201
        );
    }

    private function authorizeOrderAccess(Request $request, Restaurant $restaurant, Order $order): void
    {
        abort_unless($order->restaurant_id === $restaurant->id, 404, 'Order not found.');

        $token = (string) $request->header('X-Order-Access-Token');

        abort_unless(
            filled($token)
                && filled($order->customer_access_token_hash)
                && hash_equals($order->customer_access_token_hash, hash('sha256', $token)),
            404,
            'Order not found.'
        );
    }
}
