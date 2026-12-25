<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\OrderDeliveryRejection;
use App\Models\Payment;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class OrderController extends Controller
{
    private const EAGER_RELATIONS = [
        'restaurant',
        'deliveryZone',
        'items.restaurant',
        'items.product.images',
        'items.lateNightDeal.product.images',
        'payments',
    ];

    public function index(Request $request): JsonResponse
    {
        $user = $this->deliveryUser($request);

        $orders = $this->eligibleOrdersQuery($user)
            ->with(self::EAGER_RELATIONS)
            ->latest('placed_at')
            ->paginate(min(max($request->integer('per_page', 50), 1), 100));

        return ApiResponse::paginate(OrderResource::collection($orders)->resolve($request), $orders, 'Delivery orders retrieved.');
    }

    public function requestOrder(Request $request, Order $order): JsonResponse
    {
        $request->merge(['status' => 'confirmed']);

        return $this->status($request, $order);
    }

    public function cancelRequest(Request $request, Order $order): JsonResponse
    {
        $request->merge(['status' => 'rejected']);

        return $this->status($request, $order);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $user = $this->deliveryUser($request);
        $this->ensureEligibleOrder($order, $user);

        return ApiResponse::success(
            OrderResource::make($order->load(self::EAGER_RELATIONS)),
            'Delivery order retrieved.'
        );
    }

    public function status(Request $request, Order $order): JsonResponse
    {
        $user = $this->deliveryUser($request);
        $this->ensureEligibleOrder($order, $user);

        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,rejected,preparing,ready,picked_up,out_for_delivery,completed'],
        ]);

        $status = $validated['status'];

        if ($status === 'confirmed') {
            $result = DB::transaction(function () use ($order, $user) {
                $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();

                if ($lockedOrder === null) {
                    return 'missing';
                }

                if (in_array($lockedOrder->order_status, [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED], true)) {
                    return 'closed';
                }

                if ($lockedOrder->delivery_user_id !== null && $lockedOrder->delivery_user_id !== $user->id) {
                    return 'taken';
                }

                if (! $this->zoneBelongsToDriver($lockedOrder, $user)) {
                    return 'zone';
                }

                $lockedOrder->update([
                    'delivery_user_id' => $user->id,
                    'delivery_status' => Order::DELIVERY_STATUS_ASSIGNED,
                    'assigned_at' => now(),
                    'order_status' => Order::STATUS_CONFIRMED,
                ]);

                return $lockedOrder;
            });

            if ($result === 'taken') {
                return ApiResponse::error('تم قبول هذا الطلب مسبقاً من قِبل سائق آخر.', 409);
            }

            if ($result === 'closed') {
                return ApiResponse::error('لا يمكن قبول طلب مكتمل أو ملغى.', 422);
            }

            if ($result === 'zone') {
                return ApiResponse::error('منطقة توصيل الطلب لا تتبع حساب الديلفري الخاص بك.', 422);
            }

            if (! ($result instanceof Order)) {
                return ApiResponse::error('الطلب غير موجود.', 404);
            }

            $order = $result;
        } elseif ($status === 'rejected') {
            // Driver rejection: remember only this driver's rejection and keep the order
            // available to every other eligible delivery account.
            $released = DB::transaction(function () use ($order, $user) {
                $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();

                if ($lockedOrder === null) {
                    return false;
                }

                if ($lockedOrder->delivery_user_id !== null && $lockedOrder->delivery_user_id !== $user->id) {
                    return false;
                }

                OrderDeliveryRejection::firstOrCreate(
                    ['order_id' => $lockedOrder->id, 'delivery_user_id' => $user->id],
                    ['rejected_at' => now()]
                );

                if ($lockedOrder->delivery_user_id === $user->id) {
                    $lockedOrder->update([
                        'delivery_user_id' => null,
                        'delivery_status' => Order::DELIVERY_STATUS_PENDING,
                        'order_status' => Order::STATUS_PENDING,
                        'assigned_at' => null,
                    ]);
                }

                return true;
            });

            if (! $released) {
                return ApiResponse::error('لا يمكن رفض طلب تم تعيينه لسائق آخر.', 409);
            }

            $order = $order->fresh(self::EAGER_RELATIONS);
        } else {
            $order = DB::transaction(function () use ($order, $user, $status) {
                $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();

                if ($lockedOrder === null) {
                    return null;
                }

                if ($lockedOrder->delivery_user_id !== $user->id) {
                    return 'not_assigned';
                }

                if (in_array($lockedOrder->order_status, [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED], true)
                    && $status !== 'completed') {
                    return 'closed';
                }

                match ($status) {
                    'picked_up' => $lockedOrder->update([
                        'delivery_status' => Order::DELIVERY_STATUS_PICKED_UP,
                        'picked_up_at' => now(),
                        'order_status' => Order::STATUS_PREPARING,
                    ]),
                    'out_for_delivery' => $lockedOrder->update([
                        'delivery_status' => Order::DELIVERY_STATUS_OUT_FOR_DELIVERY,
                        'out_for_delivery_at' => now(),
                    ]),
                    'completed' => $lockedOrder->update([
                        'delivery_status' => Order::DELIVERY_STATUS_DELIVERED,
                        'delivered_at' => now(),
                        'completed_at' => now(),
                        'order_status' => Order::STATUS_COMPLETED,
                        // Payment is confirmed explicitly, never automatically on delivery.
                    ]),
                    default => $lockedOrder->update(['order_status' => $status]),
                };

                return $lockedOrder;
            });

            if ($order === 'not_assigned') {
                return ApiResponse::error('يجب قبول الطلب أولاً قبل تحديث حالته.', 403);
            }

            if ($order === 'closed') {
                return ApiResponse::error('لا يمكن تحديث طلب مكتمل أو ملغى.', 422);
            }

            if (! ($order instanceof Order)) {
                return ApiResponse::error('الطلب غير موجود.', 404);
            }
        }

        return ApiResponse::success(
            OrderResource::make($order->fresh(self::EAGER_RELATIONS)),
            'Delivery order updated.'
        );
    }

    /**
     * Explicitly confirm that a cash / manual payment was received.
     * This is the only place a delivery-driven order becomes paid.
     */
    public function confirmPayment(Request $request, Order $order): JsonResponse
    {
        $user = $this->deliveryUser($request);
        $this->ensureEligibleOrder($order, $user);

        $result = DB::transaction(function () use ($order, $user) {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();

            if ($lockedOrder === null) {
                return 'missing';
            }

            if ($lockedOrder->delivery_user_id !== $user->id) {
                return 'not_assigned';
            }

            if ($lockedOrder->order_status === Order::STATUS_CANCELLED) {
                return 'closed';
            }

            $payment = $lockedOrder->payments()->latest('id')->first();

            if ($payment === null) {
                $payment = Payment::create([
                    'restaurant_id' => $lockedOrder->restaurant_id,
                    'order_id' => $lockedOrder->id,
                    'provider' => $lockedOrder->payment_method === 'manual_payment' ? 'manual_transfer' : 'cash',
                    'amount' => $lockedOrder->total,
                    'currency' => 'ILS',
                    'status' => Payment::STATUS_PAID,
                    'paid_at' => now(),
                ]);
            } else {
                $payment->update([
                    'status' => Payment::STATUS_PAID,
                    'paid_at' => now(),
                ]);
            }

            $lockedOrder->update(['payment_status' => Order::PAYMENT_STATUS_PAID]);

            return $lockedOrder;
        });

        if ($result === 'not_assigned') {
            return ApiResponse::error('يجب قبول الطلب أولاً قبل تأكيد الدفع.', 403);
        }

        if ($result === 'closed') {
            return ApiResponse::error('لا يمكن تأكيد دفع طلب ملغى.', 422);
        }

        if (! ($result instanceof Order)) {
            return ApiResponse::error('الطلب غير موجود.', 404);
        }

        return ApiResponse::success(
            OrderResource::make($result->fresh(self::EAGER_RELATIONS)),
            'تم تأكيد استلام الدفعة بنجاح'
        );
    }

    private function deliveryUser(Request $request): User
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('delivery'), 403);
        abort_unless((bool) $user->delivery_delivery_enabled, 403, 'Delivery is disabled for this account.');

        return $user;
    }

    private function eligibleOrdersQuery(User $user): Builder
    {
        return Order::query()
            ->where('order_type', Order::TYPE_DELIVERY)
            ->whereNull('archived_at')
            ->whereDoesntHave('deliveryRejections', fn (Builder $query) => $query->where('delivery_user_id', $user->id))
            ->where(function (Builder $query) use ($user): void {
                $query->whereNull('delivery_user_id')
                    ->orWhere('delivery_user_id', $user->id);
            })
            // Orders in a zone owned by another delivery account stay with that
            // account; shared zones are available to all delivery accounts.
            ->where(function (Builder $query) use ($user): void {
                $query->whereDoesntHave('deliveryZone', function (Builder $zoneQuery) use ($user): void {
                    $zoneQuery->whereNotNull('delivery_user_id')
                        ->where('delivery_user_id', '!=', $user->id);
                });
            });
    }

    private function ensureEligibleOrder(Order $order, User $user): void
    {
        abort_unless($order->order_type === Order::TYPE_DELIVERY, 404);
        abort_unless($order->archived_at === null, 404);
        abort_unless(
            $order->delivery_user_id === null || $order->delivery_user_id === $user->id,
            403
        );
        abort_unless($this->zoneBelongsToDriver($order, $user), 403);
    }

    private function zoneBelongsToDriver(Order $order, User $user): bool
    {
        if ($order->delivery_zone_id === null) {
            return true;
        }

        $zone = $order->deliveryZone()->first();

        if ($zone === null) {
            return true;
        }

        return $zone->delivery_user_id === null || $zone->delivery_user_id === $user->id;
    }
}
