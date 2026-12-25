<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('platform_settings')
            ->where('key', 'platform_name')
            ->whereIn('value', ['Vexo', 'VEXO', 'Tablio', 'TABLIO'])
            ->update(['value' => 'Prestige']);
    }

    public function down(): void
    {
        DB::table('platform_settings')
            ->where('key', 'platform_name')
            ->where('value', 'Prestige')
            ->update(['value' => 'VEXO']);
    }
};
