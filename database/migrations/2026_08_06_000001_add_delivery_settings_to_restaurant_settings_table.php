<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->decimal('minimum_delivery_order', 10, 2)->default(0)->after('enable_delivery');
            $table->unsignedInteger('estimated_delivery_time')->nullable()->after('minimum_delivery_order');
            $table->boolean('delivery_notes_enabled')->default(true)->after('estimated_delivery_time');
            $table->boolean('delivery_payment_cash_enabled')->default(true)->after('delivery_notes_enabled');
            $table->boolean('delivery_payment_online_enabled')->default(true)->after('delivery_payment_cash_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'minimum_delivery_order',
                'estimated_delivery_time',
                'delivery_notes_enabled',
                'delivery_payment_cash_enabled',
                'delivery_payment_online_enabled',
            ]);
        });
    }
};
