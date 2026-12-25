<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurant_daily_rollovers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('restaurant_id')->constrained()->cascadeOnDelete();
            $table->date('business_date');
            $table->timestamp('rolled_over_at');
            $table->foreignId('rolled_over_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unique(['restaurant_id', 'business_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_daily_rollovers');
    }
};
