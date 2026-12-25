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
            $table->string('payment_bank_palestine', 30)->nullable();
            $table->string('payment_palpay', 30)->nullable();
            $table->string('payment_jawwal_pay', 30)->nullable();
            $table->boolean('payment_bank_palestine_enabled')->default(false);
            $table->boolean('payment_palpay_enabled')->default(false);
            $table->boolean('payment_jawwal_pay_enabled')->default(false);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->string('payment_bank_palestine', 30)->nullable();
            $table->string('payment_palpay', 30)->nullable();
            $table->string('payment_jawwal_pay', 30)->nullable();
            $table->boolean('payment_bank_palestine_enabled')->default(false);
            $table->boolean('payment_palpay_enabled')->default(false);
            $table->boolean('payment_jawwal_pay_enabled')->default(false);
        });

        \DB::table('restaurant_settings')
            ->whereNotNull('payment_phone')
            ->update([
                'payment_bank_palestine' => \DB::raw('payment_phone'),
                'payment_bank_palestine_enabled' => true,
            ]);
    }

    public function down(): void
    {
        Schema::table('restaurant_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
                'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
            ]);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn([
                'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
                'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
            ]);
        });
    }
};
