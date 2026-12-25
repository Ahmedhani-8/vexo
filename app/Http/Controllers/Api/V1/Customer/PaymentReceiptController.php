<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

final class PaymentReceiptController extends Controller
{
    public function __invoke(Request $request, Payment $payment)
    {
        $user = $request->user();
        $order = $payment->order;
        $isAssignedDelivery = $user->hasRole('delivery')
            && (int) $order?->delivery_user_id === (int) $user->id;
        $isPendingDeliveryOffer = $user->hasRole('delivery')
            && $order?->order_type === 'delivery'
            && $order->delivery_user_id === null;

        abort_unless(
            $user->hasRole('super-admin')
                || $isAssignedDelivery
                || $isPendingDeliveryOffer
                || $user->canManageRestaurantById($payment->restaurant_id),
            403
        );

        $path = data_get($payment->raw_response_json, 'receipt_path');
        abort_unless(is_string($path) && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }
}
