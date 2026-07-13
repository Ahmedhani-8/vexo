<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->decimal('discount_price', 10, 2)->nullable()->after('price');
            $table->unsignedInteger('position')->default(0)->after('prep_time_minutes');
            $table->unsignedSmallInteger('calories')->nullable()->after('position');
            $table->text('tags')->nullable()->after('calories');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropColumn(['discount_price', 'position', 'calories', 'tags']);
        });
    }
};
