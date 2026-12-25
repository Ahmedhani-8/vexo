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
            $table->foreign('driver_id')->references('id')->on('drivers')->nullOnDelete();

            $table->timestamp('assigned_at')->nullable()->after('driver_id');
            $table->timestamp('picked_up_at')->nullable()->after('assigned_at');
            $table->timestamp('out_for_delivery_at')->nullable()->after('picked_up_at');
            $table->timestamp('delivered_at')->nullable()->after('out_for_delivery_at');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn([
                'assigned_at',
                'picked_up_at',
                'out_for_delivery_at',
                'delivered_at',
            ]);

            $table->dropForeign(['driver_id']);
        });
    }
};
