<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('restaurants', function (Blueprint $table): void {
            $table->text('description')->nullable()->after('name');
        });

        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->decimal('minimum_order_amount', 8, 2)->default(0)->after('service_charge_rate');
            $table->unsignedSmallInteger('preparation_time_minutes')->default(15)->after('minimum_order_amount');
            $table->boolean('customer_notes_enabled')->default(true)->after('preparation_time_minutes');
            $table->string('primary_color', 7)->default('#0d9488')->after('customer_notes_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('restaurants', function (Blueprint $table): void {
            $table->dropColumn('description');
        });

        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'minimum_order_amount',
                'preparation_time_minutes',
                'customer_notes_enabled',
                'primary_color',
            ]);
        });
    }
};
