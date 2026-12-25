<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('restaurant_settings')
            ->where('primary_color', '#0d9488')
            ->update(['primary_color' => '#FF9408']);
    }

    public function down(): void
    {
        DB::table('restaurant_settings')
            ->where('primary_color', '#FF9408')
            ->update(['primary_color' => '#0d9488']);
    }
};
