<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_daily_rollovers', function (Blueprint $table): void {
            $table->id();
            $table->date('business_date')->unique();
            $table->timestamp('rolled_over_at');
            $table->foreignId('rolled_over_by')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_daily_rollovers');
    }
};
