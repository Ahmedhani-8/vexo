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
            $table->boolean('late_night_enabled')->default(false);
            $table->boolean('late_night_manual_active')->default(false);
            $table->time('late_night_start_time')->nullable();
            $table->time('late_night_end_time')->nullable();
        });

        Schema::create('late_night_deals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('restaurant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('discount_percentage');
            $table->unsignedInteger('available_quantity');
            $table->unsignedInteger('remaining_quantity');
            $table->boolean('is_active')->default(true);
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->index(['restaurant_id', 'is_active']);
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->foreignId('late_night_deal_id')->nullable()->after('restaurant_offer_id')->constrained('late_night_deals')->nullOnDelete();
            $table->decimal('original_price_snapshot', 10, 2)->nullable()->after('unit_price_snapshot');
            $table->unsignedTinyInteger('discount_percentage_snapshot')->nullable()->after('original_price_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('late_night_deal_id');
            $table->dropColumn(['original_price_snapshot', 'discount_percentage_snapshot']);
        });
        Schema::dropIfExists('late_night_deals');
        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->dropColumn(['late_night_enabled', 'late_night_manual_active', 'late_night_start_time', 'late_night_end_time']);
        });
    }
};
