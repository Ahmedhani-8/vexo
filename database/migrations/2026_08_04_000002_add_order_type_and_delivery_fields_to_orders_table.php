<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('order_type', 20)->default('dine_in')->after('source');
            $table->timestamp('pickup_at')->nullable()->after('customer_phone');
            $table->foreignId('delivery_zone_id')->nullable()->after('pickup_at')->constrained('delivery_zones')->nullOnDelete();
            $table->string('delivery_address')->nullable()->after('delivery_zone_id');
            $table->string('delivery_landmark', 255)->nullable()->after('delivery_address');
            $table->text('delivery_notes')->nullable()->after('delivery_landmark');
            $table->decimal('delivery_fee', 10, 2)->default(0)->after('delivery_notes');
            $table->unsignedBigInteger('driver_id')->nullable()->after('delivery_fee');
            $table->string('delivery_status', 30)->nullable()->after('driver_id');
            $table->string('payment_method', 50)->nullable()->after('delivery_status');

            $table->index(['restaurant_id', 'created_at'], 'orders_restaurant_created_at_index');
            $table->index(['restaurant_id', 'order_type', 'order_status'], 'orders_restaurant_type_status_index');
            $table->index('driver_id', 'orders_driver_id_index');
            $table->index('delivery_zone_id', 'orders_delivery_zone_id_index');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropForeign(['delivery_zone_id']);
            $table->dropIndex('orders_restaurant_created_at_index');
            $table->dropIndex('orders_restaurant_type_status_index');
            $table->dropIndex('orders_driver_id_index');
            $table->dropIndex('orders_delivery_zone_id_index');
            $table->dropColumn([
                'order_type',
                'pickup_at',
                'delivery_zone_id',
                'delivery_address',
                'delivery_landmark',
                'delivery_notes',
                'delivery_fee',
                'driver_id',
                'delivery_status',
                'payment_method',
            ]);
        });
    }
};
