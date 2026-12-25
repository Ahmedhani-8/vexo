<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->boolean('delivery_takeaway_enabled')->default(true)->after('status');
            $table->boolean('delivery_delivery_enabled')->default(true)->after('delivery_takeaway_enabled');
        });

        Schema::table('delivery_zones', function (Blueprint $table): void {
            $table->foreignId('restaurant_id')->nullable()->change();
            $table->foreignId('delivery_user_id')->nullable()->after('restaurant_id')->constrained('users')->nullOnDelete();
            $table->index(['delivery_user_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::table('delivery_zones', function (Blueprint $table): void {
            $table->dropForeign(['delivery_user_id']);
            $table->dropIndex(['delivery_user_id', 'is_active']);
            $table->dropColumn('delivery_user_id');
            $table->foreignId('restaurant_id')->nullable(false)->change();
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['delivery_takeaway_enabled', 'delivery_delivery_enabled']);
        });
    }
};
