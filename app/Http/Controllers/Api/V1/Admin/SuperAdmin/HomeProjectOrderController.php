<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class HomeProjectOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()
            ->where('is_home_project', true)
            ->with(['restaurant:id,name,slug,phone,city,address', 'restaurant.owner:id,name,phone', 'items.product.images', 'deliveryZone', 'payments'])
            ->with('restaurant.owner:id,name,phone');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhere('customer_name', 'like', "%{$search}%")
                  ->orWhere('customer_phone', 'like', "%{$search}%")
                  ->orWhereHas('restaurant', function ($rq) use ($search) {
                      $rq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('order_status', $status);
            }
        }

        if ($paymentStatus = $request->input('payment_status')) {
            if ($paymentStatus !== 'all') {
                $query->where('payment_status', $paymentStatus);
            }
        }

        if ($projectId = $request->input('project_id')) {
            $query->where('restaurant_id', $projectId);
        }

        if ($driverId = $request->input('delivery_user_id')) {
            $query->where('delivery_user_id', $driverId);
        }

        if ($date = $request->input('date')) {
            if ($date === 'today') {
                $query->whereDate('placed_at', now()->toDateString());
            } elseif ($date === 'yesterday') {
                $query->whereDate('placed_at', now()->subDay()->toDateString());
            } elseif ($date === 'week') {
                $query->where('placed_at', '>=', now()->subDays(7));
            } elseif ($date === 'month') {
                $query->where('placed_at', '>=', now()->subDays(30));
            } else {
                $query->whereDate('placed_at', $date);
            }
        }

        $orders = $query->latest('placed_at')->paginate(min(max($request->integer('per_page', 15), 1), 100));

        return ApiResponse::paginate(
            OrderResource::collection($orders)->resolve($request),
            $orders,
            'Home project orders retrieved.'
        );
    }

    public function stats(): JsonResponse
    {
        $base = Order::where('is_home_project', true);

        return ApiResponse::success([
            'total' => (clone $base)->count(),
            'pending' => (clone $base)->where('order_status', Order::STATUS_PENDING)->count(),
            'unassigned' => (clone $base)->where('order_status', Order::STATUS_PENDING)->whereNull('delivery_user_id')->count(),
            'confirmed' => (clone $base)->whereIn('order_status', [Order::STATUS_CONFIRMED, Order::STATUS_PREPARING, Order::STATUS_READY])->count(),
            'out_for_delivery' => (clone $base)->where('delivery_status', Order::DELIVERY_STATUS_OUT_FOR_DELIVERY)->count(),
            'delivered' => (clone $base)->where('order_status', Order::STATUS_COMPLETED)->count(),
            'cancelled' => (clone $base)->where('order_status', Order::STATUS_CANCELLED)->count(),
            'unpaid' => (clone $base)->where('payment_status', '!=', Order::PAYMENT_STATUS_PAID)->count(),
            'revenue' => round((float) (clone $base)->where('payment_status', Order::PAYMENT_STATUS_PAID)->sum('total'), 2),
        ], 'Home project order stats retrieved.');
    }

    public function unreadCount(): JsonResponse
    {
        $pending = Order::where('is_home_project', true)
            ->where('order_status', Order::STATUS_PENDING)
            ->count();

        $latest = Order::where('is_home_project', true)
            ->latest('id')
            ->select('id', 'order_number', 'restaurant_id', 'customer_name', 'total', 'placed_at')
            ->with('restaurant:id,name')
            ->first();

        return ApiResponse::success([
            'pending_count' => $pending,
            'latest' => $latest,
        ], 'Unread count retrieved.');
    }

    public function show(string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber)
            ->with([
                'restaurant',
                'restaurant.owner:id,name,phone,email',
                'items.product.images',
                'deliveryZone',
                'payments',
                'deliveryRejections.deliveryUser:id,name,phone',
            ])
            ->firstOrFail();

        $deliveryDriver = null;
        if ($order->delivery_user_id) {
            $deliveryDriver = User::select('id', 'name', 'phone', 'email')->find($order->delivery_user_id);
        }

        return ApiResponse::success([
            'order' => OrderResource::make($order),
            'delivery_driver' => $deliveryDriver,
        ], 'Home project order retrieved.');
    }

    public function assignDelivery(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        if (in_array($order->order_status, [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED], true)) {
            return ApiResponse::error('لا يمكن تعيين سائق لطلب مكتمل أو ملغى.', 422);
        }

        $validated = $request->validate([
            'delivery_user_id' => ['required', 'exists:users,id'],
        ]);

        $driver = User::query()
            ->role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->find($validated['delivery_user_id']);

        if ($driver === null) {
            return ApiResponse::error('الحساب المحدد ليس حساب ديلفري نشطاً ومتاحاً للتوصيل.', 422);
        }

        if ($order->delivery_zone_id !== null) {
            $zone = $order->deliveryZone()->first();
            $zoneIsEligible = $zone !== null
                && ($zone->restaurant_id === $order->restaurant_id
                    || $zone->delivery_user_id === null
                    || $zone->delivery_user_id === $driver->id);

            if (! $zoneIsEligible) {
                return ApiResponse::error('منطقة توصيل الطلب لا تتبع سائق الديلفري المحدد.', 422);
            }
        }

        $order->update([
            'delivery_user_id' => $driver->id,
            'delivery_status' => Order::DELIVERY_STATUS_ASSIGNED,
            'assigned_at' => now(),
            'order_status' => Order::STATUS_CONFIRMED,
        ]);

        return ApiResponse::success(
            ['order' => OrderResource::make($order->fresh(['restaurant', 'items.product.images', 'deliveryZone', 'payments']))],
            'تم تعيين سائق الديلفري للطلب بنجاح'
        );
    }

    public function updateStatus(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,preparing,ready,completed,cancelled'],
        ]);

        $order->update([
            'order_status' => $validated['status'],
            'completed_at' => $validated['status'] === Order::STATUS_COMPLETED ? now() : $order->completed_at,
        ]);

        return ApiResponse::success(
            ['order' => OrderResource::make($order->fresh(['restaurant', 'items.product.images', 'deliveryZone', 'payments']))],
            'تم تحديث حالة الطلب بنجاح'
        );
    }

    public function updatePaymentStatus(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        $validated = $request->validate([
            'payment_status' => ['required', 'in:pending,paid,failed,refunded,cancelled'],
        ]);

        $paymentStatus = $validated['payment_status'];

        DB::transaction(function () use ($order, $paymentStatus) {
            $order->update(['payment_status' => $paymentStatus]);

            $payment = $order->payments()->latest('id')->first();
            if ($payment === null) {
                return;
            }

            if ($paymentStatus === Order::PAYMENT_STATUS_PAID) {
                $payment->update(['status' => Payment::STATUS_PAID, 'paid_at' => now()]);
            } elseif ($paymentStatus === Order::PAYMENT_STATUS_REFUNDED) {
                $payment->update(['status' => Payment::STATUS_CANCELLED]);
            } elseif ($paymentStatus === Order::PAYMENT_STATUS_FAILED) {
                $payment->update(['status' => Payment::STATUS_FAILED]);
            } elseif ($paymentStatus === Order::PAYMENT_STATUS_CANCELLED) {
                $payment->update(['status' => Payment::STATUS_CANCELLED]);
            } else {
                $payment->update(['status' => Payment::STATUS_PENDING, 'paid_at' => null]);
            }
        });

        return ApiResponse::success(
            ['order' => OrderResource::make($order->fresh(['restaurant', 'items.product.images', 'deliveryZone', 'payments']))],
            $paymentStatus === Order::PAYMENT_STATUS_PAID
                ? 'تم تأكيد استلام الدفعة بنجاح'
                : 'تم تحديث حالة الدفع بنجاح'
        );
    }
}
