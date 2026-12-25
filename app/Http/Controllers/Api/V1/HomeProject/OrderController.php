<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\HomeProject;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class OrderController extends Controller
{
    /** @var array<string, array<int, string>> */
    private const ALLOWED_TRANSITIONS = [
        Order::STATUS_PENDING => [Order::STATUS_CONFIRMED, Order::STATUS_CANCELLED],
        Order::STATUS_CONFIRMED => [Order::STATUS_PREPARING, Order::STATUS_CANCELLED],
        Order::STATUS_PREPARING => [Order::STATUS_READY, Order::STATUS_CANCELLED],
        Order::STATUS_READY => [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED],
    ];

    private function resolveProject(Request $request): Restaurant
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('home-project-owner'), 403, 'Unauthorized.');

        $project = Restaurant::where('owner_user_id', $user->id)
            ->homeProjects()
            ->first();

        abort_unless($project !== null, 404, 'Home project not found.');
        abort_unless($project->is_active, 403, 'Your home project account is suspended.');

        return $project;
    }

    public function index(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $query = Order::query()
            ->where('restaurant_id', $project->id)
            ->where('is_home_project', true)
            ->with(['items.product.images', 'deliveryZone', 'payments', 'restaurant:id,name,slug']);

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('order_status', $status);
            }
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhere('customer_name', 'like', "%{$search}%")
                  ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        if ($date = $request->input('date')) {
            if ($date === 'today') {
                $query->whereDate('placed_at', today());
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

    public function unreadCount(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $pending = Order::where('restaurant_id', $project->id)
            ->where('is_home_project', true)
            ->where('order_status', Order::STATUS_PENDING)
            ->count();

        $latest = Order::where('restaurant_id', $project->id)
            ->where('is_home_project', true)
            ->latest('id')
            ->select('id', 'order_number', 'customer_name', 'total', 'placed_at')
            ->first();

        return ApiResponse::success([
            'pending_count' => $pending,
            'latest' => $latest,
        ], 'Unread count retrieved.');
    }

    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $project = $this->resolveProject($request);

        $order = $this->projectOrderQuery($project, $orderNumber)
            ->with(['items.product.images', 'deliveryZone', 'payments'])
            ->firstOrFail();

        $deliveryDriver = null;
        if ($order->delivery_user_id) {
            $deliveryDriver = User::select('id', 'name', 'phone')->find($order->delivery_user_id);
        }

        return ApiResponse::success([
            'order' => OrderResource::make($order),
            'delivery_driver' => $deliveryDriver,
        ], 'Home project order retrieved.');
    }

    public function updateStatus(Request $request, string $orderNumber): JsonResponse
    {
        $project = $this->resolveProject($request);

        $order = $this->projectOrderQuery($project, $orderNumber)->firstOrFail();

        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,preparing,ready,completed,cancelled'],
        ]);

        $status = $validated['status'];

        if ($order->order_status === $status) {
            return ApiResponse::success(
                OrderResource::make($order->fresh(['items.product.images', 'deliveryZone', 'payments'])),
                'حالة الطلب محدثة بالفعل.'
            );
        }

        $allowed = self::ALLOWED_TRANSITIONS[$order->order_status] ?? [];
        if (! in_array($status, $allowed, true)) {
            return ApiResponse::error('لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية للطلب.', 422);
        }

        $attributes = ['order_status' => $status];

        if ($status === Order::STATUS_COMPLETED) {
            $attributes['completed_at'] = now();
        }

        $order->update($attributes);

        return ApiResponse::success(
            OrderResource::make($order->fresh(['items.product.images', 'deliveryZone', 'payments'])),
            'تم تحديث حالة الطلب'
        );
    }

    private function projectOrderQuery(Restaurant $project, string $orderNumber)
    {
        return Order::query()
            ->where('restaurant_id', $project->id)
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber);
    }
}
