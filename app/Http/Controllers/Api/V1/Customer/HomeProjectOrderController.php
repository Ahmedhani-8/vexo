<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Order\OrderResource;
use App\Models\DeliveryZone;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Restaurant;
use App\Models\User;
use App\Support\Orders\OrderNumberGenerator;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class HomeProjectOrderController extends Controller
{
    public function __construct(private readonly OrderNumberGenerator $orderNumbers)
    {
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'project_slug' => ['required', 'string'],
            'customer_name' => ['required', 'string', 'min:2', 'max:150'],
            'customer_phone' => ['required', 'string', 'min:6', 'max:30'],
            'delivery_address' => ['required', 'string', 'max:255'],
            'delivery_landmark' => ['nullable', 'string', 'max:255'],
            'delivery_notes' => ['nullable', 'string', 'max:1000'],
            'delivery_zone_id' => ['nullable', 'integer'],
            'payment_method' => ['required', 'in:cash,manual_payment'],
            'account_name' => ['nullable', 'string', 'max:150'],
            'payment_phone' => ['nullable', 'string', 'max:30'],
            'receipt' => ['nullable', 'image', 'max:5120'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ], [
            'project_slug.required' => 'المشروع المنزلي مطلوب',
            'customer_name.required' => 'اسم العميل مطلوب',
            'customer_phone.required' => 'رقم هاتف العميل مطلوب',
            'delivery_address.required' => 'عنوان التوصيل مطلوب',
            'items.required' => 'السلة فارغة',
        ]);

        $project = Restaurant::query()
            ->homeProjects()
            ->where('is_active', true)
            ->where('slug', $validated['project_slug'])
            ->with('settings')
            ->first();

        if (! $project) {
            return ApiResponse::error('المشروع المنزلي غير موجود أو غير متاح حالياً.', 404);
        }

        if ($project->settings !== null && (! $project->settings->accept_orders || ! $project->settings->enable_delivery)) {
            return ApiResponse::error('المشروع المنزلي لا يستقبل طلبات التوصيل حالياً.', 422);
        }

        // Reuse the existing delivery system: the order is delivered by the active delivery account.
        $deliveryUser = User::role('delivery')
            ->where('status', 'active')
            ->where('delivery_delivery_enabled', true)
            ->first();

        $orderResult = DB::transaction(function () use ($validated, $project, $request, $deliveryUser) {
            $subtotal = 0.00;
            $orderItemsData = [];

            foreach ($validated['items'] as $itemInput) {
                $product = Product::where('id', $itemInput['product_id'])->lockForUpdate()->first();

                if (! $product) {
                    abort(422, 'أحد المنتجات المطلوبة غير موجود.');
                }

                // Enforce single home project per order rule.
                if ($product->restaurant_id !== $project->id) {
                    abort(422, 'لا يمكن دمج منتجات من مشاريع منزلية مختلفة في نفس الطلب.');
                }

                if (! $product->is_available) {
                    abort(422, "المنتج «{$product->name}» غير متاح للطلب حالياً.");
                }

                if ($product->stock_quantity !== null && $product->stock_quantity < $itemInput['quantity']) {
                    abort(422, "الكمية المطلوبة للمنتج «{$product->name}» غير متوفرة بالمخزون.");
                }

                if ($product->stock_quantity !== null) {
                    $product->decrement('stock_quantity', $itemInput['quantity']);
                }

                $price = (float) $product->price;
                $lineTotal = round($price * $itemInput['quantity'], 2);
                $subtotal += $lineTotal;

                $orderItemsData[] = [
                    'product_id' => $product->id,
                    'restaurant_id' => $project->id,
                    'product_name_snapshot' => $product->name,
                    'unit_price_snapshot' => $price,
                    'quantity' => $itemInput['quantity'],
                    'line_total' => $lineTotal,
                    'notes' => $itemInput['notes'] ?? null,
                ];
            }

            $deliveryFee = 0.00;
            $zoneId = null;
            if (! empty($validated['delivery_zone_id'])) {
                $zone = DeliveryZone::query()
                    ->where('is_active', true)
                    ->where('delivery_user_id', $deliveryUser?->id)
                    ->where('id', $validated['delivery_zone_id'])
                    ->first();

                if (! $zone) {
                    throw ValidationException::withMessages([
                        'delivery_zone_id' => ['منطقة التوصيل المحددة غير متاحة.'],
                    ]);
                }

                if ((float) $zone->minimum_order_amount > 0 && $subtotal < (float) $zone->minimum_order_amount) {
                    throw ValidationException::withMessages([
                        'delivery_zone_id' => [
                            'الحد الأدنى للطلب في هذه المنطقة هو '.number_format((float) $zone->minimum_order_amount, 2).' ₪.',
                        ],
                    ]);
                }

                $deliveryFee = (float) $zone->fee;
                $zoneId = $zone->id;
            }

            $total = round($subtotal + $deliveryFee, 2);
            $orderNumber = $this->orderNumbers->generate();
            $customerToken = Str::random(64);

            $order = Order::create([
                'restaurant_id' => $project->id,
                'order_number' => $orderNumber,
                'customer_name' => trim($validated['customer_name']),
                'customer_phone' => trim($validated['customer_phone']),
                'customer_access_token_hash' => hash('sha256', $customerToken),
                'subtotal' => $subtotal,
                'discount_total' => 0.00,
                'tax_total' => 0.00,
                'service_charge_total' => 0.00,
                'delivery_fee' => $deliveryFee,
                'total' => $total,
                'order_type' => Order::TYPE_DELIVERY,
                'is_home_project' => true,
                'is_late_night' => false,
                'source' => 'home_project_online',
                'order_status' => Order::STATUS_PENDING,
                'delivery_status' => Order::DELIVERY_STATUS_PENDING,
                'payment_status' => Order::PAYMENT_STATUS_PENDING,
                'payment_method' => $validated['payment_method'],
                'delivery_address' => trim($validated['delivery_address']),
                'delivery_landmark' => isset($validated['delivery_landmark']) ? trim($validated['delivery_landmark']) : null,
                'delivery_notes' => isset($validated['delivery_notes']) ? trim($validated['delivery_notes']) : null,
                'delivery_zone_id' => $zoneId,
                'placed_at' => now(),
            ]);

            foreach ($orderItemsData as $itemData) {
                $order->items()->create($itemData);
            }

            // Manual/electronic transfer: store the receipt for the delivery account to confirm later.
            // Never mark a manual payment as paid automatically.
            if ($validated['payment_method'] === 'manual_payment') {
                $receiptPath = $request->hasFile('receipt')
                    ? $request->file('receipt')->store('payment-receipts', 'local')
                    : null;

                Payment::create([
                    'restaurant_id' => $project->id,
                    'order_id' => $order->id,
                    'provider' => 'manual_transfer',
                    'amount' => $total,
                    'currency' => 'ILS',
                    'status' => Payment::STATUS_PENDING,
                    'raw_response_json' => [
                        'payment_method' => 'transfer',
                        'account_name' => $validated['account_name'] ?? null,
                        'payment_phone' => $validated['payment_phone'] ?? null,
                        'receipt_path' => $receiptPath,
                    ],
                ]);
            }

            $order->setAttribute('customer_access_token', $customerToken);

            return $order;
        });

        return ApiResponse::success(
            OrderResource::make($orderResult->load(['restaurant', 'deliveryZone', 'items', 'payments'])),
            'تم إنشاء طلبك بنجاح وسيتواصل معك الديلفري قريباً.',
            201
        );
    }

    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('is_home_project', true)
            ->where('order_number', $orderNumber)
            ->with(['restaurant:id,name,slug,phone,city,address,logo_path', 'items', 'deliveryZone', 'payments'])
            ->first();

        abort_unless($order !== null, 404);

        $token = (string) $request->header('X-Order-Access-Token', '');
        abort_unless(
            $token !== '' && hash_equals((string) $order->customer_access_token_hash, hash('sha256', $token)),
            404
        );

        return ApiResponse::success(
            OrderResource::make($order),
            'Order retrieved.'
        );
    }
}
