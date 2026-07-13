<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('restaurant_settings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('restaurant_id')->unique()->constrained('restaurants')->cascadeOnDelete();
            $table->string('locale', 10)->default('en');
            $table->string('currency', 3)->default('USD');
            $table->string('timezone')->default('UTC');
            $table->decimal('tax_rate', 8, 2)->default(0);
            $table->decimal('service_charge_rate', 8, 2)->default(0);
            $table->boolean('accept_orders')->default(true);
            $table->boolean('accept_payments')->default(true);
            $table->json('working_hours')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_settings');
    }
};
