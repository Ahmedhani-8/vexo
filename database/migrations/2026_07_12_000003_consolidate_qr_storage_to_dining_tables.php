<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('dining_tables', 'qr_image_path')) {
            Schema::table('dining_tables', function (Blueprint $table): void {
                $table->string('qr_image_path')->nullable()->after('is_active');
            });
        }

        if (Schema::hasTable('qr_codes')) {
            $rows = DB::table('qr_codes')
                ->select('table_id', 'qr_image_path')
                ->whereNotNull('qr_image_path')
                ->orderByDesc('id')
                ->get()
                ->unique('table_id');

            foreach ($rows as $row) {
                DB::table('dining_tables')
                    ->where('id', $row->table_id)
                    ->update(['qr_image_path' => $row->qr_image_path]);
            }

            Schema::dropIfExists('qr_codes');
        }
    }

    public function down(): void
    {
        Schema::create('qr_codes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('table_id')->constrained('dining_tables')->cascadeOnDelete();
            $table->string('token')->unique();
            $table->string('qr_image_path')->nullable();
            $table->timestamp('generated_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->index(['restaurant_id', 'table_id']);
        });

        $rows = DB::table('dining_tables')
            ->select('id as table_id', 'qr_image_path', 'restaurant_id')
            ->whereNotNull('qr_image_path')
            ->get();

        foreach ($rows as $row) {
            DB::table('qr_codes')->insert([
                'restaurant_id' => $row->restaurant_id,
                'table_id' => $row->table_id,
                'token' => DB::table('dining_tables')->where('id', $row->table_id)->value('qr_token'),
                'qr_image_path' => $row->qr_image_path,
                'generated_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('dining_tables', function (Blueprint $table): void {
            $table->dropColumn('qr_image_path');
        });
    }
};
