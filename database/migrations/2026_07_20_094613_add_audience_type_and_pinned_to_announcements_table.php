<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('announcements', function (Blueprint $table): void {
            $table->string('audience_type')->default('all')->after('type');
            $table->boolean('is_pinned')->default(false)->after('is_active');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()->after('expires_at');
            $table->timestamp('closed_at')->nullable()->after('expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('announcements', function (Blueprint $table): void {
            $table->dropForeign(['created_by']);
            $table->dropColumn(['audience_type', 'is_pinned', 'created_by', 'closed_at']);
        });
    }
};
