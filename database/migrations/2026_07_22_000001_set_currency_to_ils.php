<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('restaurants')->update(['currency' => 'ILS']);
        DB::table('restaurant_settings')->update(['currency' => 'ILS']);
        DB::table('payments')->update(['currency' => 'ILS']);
    }

    public function down(): void
    {
        // Irreversible — currency is always ILS
    }
};
