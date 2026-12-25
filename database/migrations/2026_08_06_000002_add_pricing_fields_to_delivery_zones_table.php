<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('delivery_zones', function (Blueprint $table): void {
            $table->decimal('minimum_order_amount', 10, 2)->default(0)->after('fee');
            $table->unsignedInteger('estimated_minutes')->nullable()->after('minimum_order_amount');
        });
    }

    public function down(): void
    {
        Schema::table('delivery_zones', function (Blueprint $table): void {
            $table->dropColumn(['minimum_order_amount', 'estimated_minutes']);
        });
    }
};
