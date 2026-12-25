<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->boolean('is_late_night')->default(false)->after('order_type');
            $table->foreignId('delivery_user_id')->nullable()->after('driver_id')->constrained('users')->nullOnDelete();
            $table->index(['is_late_night', 'order_type', 'order_status']);
        });

        DB::statement(
            "UPDATE orders
             SET is_late_night = 1
             WHERE EXISTS (
                 SELECT 1 FROM order_items
                 WHERE order_items.order_id = orders.id
                   AND order_items.late_night_deal_id IS NOT NULL
             )
             AND NOT EXISTS (
                 SELECT 1 FROM order_items
                 WHERE order_items.order_id = orders.id
                   AND order_items.late_night_deal_id IS NULL
             )"
        );
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropForeign(['delivery_user_id']);
            $table->dropIndex(['is_late_night', 'order_type', 'order_status']);
            $table->dropColumn(['is_late_night', 'delivery_user_id']);
        });
    }
};
