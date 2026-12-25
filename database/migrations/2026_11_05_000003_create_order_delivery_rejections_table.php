<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('order_delivery_rejections')) {
            Schema::create('order_delivery_rejections', function (Blueprint $table) {
                $table->id();
                $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
                $table->foreignId('delivery_user_id')->constrained('users')->cascadeOnDelete();
                $table->timestamp('rejected_at')->useCurrent();
                $table->timestamps();

                $table->unique(['order_id', 'delivery_user_id']);
                $table->index('delivery_user_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('order_delivery_rejections');
    }
};

