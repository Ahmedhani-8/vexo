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
        Schema::create('project_registrations', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code')->unique();
            $table->string('full_name');
            $table->string('phone_country_code', 10)->default('+970');
            $table->string('phone');
            $table->string('whatsapp_country_code', 10)->default('+970');
            $table->string('whatsapp');
            $table->string('business_name');
            $table->string('business_type');
            $table->string('city');
            $table->string('area')->nullable();
            $table->string('email')->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 30)->default('new'); // new, under_review, contacted, approved, rejected
            $table->text('admin_notes')->nullable();
            $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index('status');
            $table->index('created_at');
            $table->index('reviewed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_registrations');
    }
};

