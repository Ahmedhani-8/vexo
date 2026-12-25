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
            $table->boolean('enable_waiter_call')->default(false)->after('accept_payments');
            $table->boolean('enable_bill_request')->default(false)->after('enable_waiter_call');
            $table->boolean('enable_takeaway')->default(false)->after('enable_bill_request');
            $table->boolean('enable_delivery')->default(false)->after('enable_takeaway');
            $table->boolean('enable_surprise_me')->default(false)->after('enable_delivery');
            $table->boolean('enable_vexo_buddy')->default(false)->after('enable_surprise_me');
            $table->string('driver_assignment_mode', 20)->default('approval')->after('enable_vexo_buddy');
        });
    }

    public function down(): void
    {
        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'enable_waiter_call',
                'enable_bill_request',
                'enable_takeaway',
                'enable_delivery',
                'enable_surprise_me',
                'enable_vexo_buddy',
                'driver_assignment_mode',
            ]);
        });
    }
};
