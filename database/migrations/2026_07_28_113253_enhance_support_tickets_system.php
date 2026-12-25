<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('support_tickets', function (Blueprint $table): void {
            $table->string('ticket_number')->unique()->nullable()->after('id');
            $table->string('category')->default('other')->after('priority');
            $table->timestamp('last_reply_at')->nullable()->after('closed_at');
        });

        Schema::table('support_ticket_replies', function (Blueprint $table): void {
            $table->string('attachment_path')->nullable()->after('is_staff_reply');
        });

        // Backfill ticket numbers
        $tickets = DB::table('support_tickets')->orderBy('id')->get();
        foreach ($tickets as $index => $ticket) {
            $date = $ticket->created_at ? date('Ymd', strtotime($ticket->created_at)) : date('Ymd');
            $number = str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT);
            DB::table('support_tickets')
                ->where('id', $ticket->id)
                ->update(['ticket_number' => "SUP-{$date}-{$number}"]);
        }

        Schema::table('support_tickets', function (Blueprint $table): void {
            $table->string('ticket_number')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('support_ticket_replies', function (Blueprint $table): void {
            $table->dropColumn('attachment_path');
        });

        Schema::table('support_tickets', function (Blueprint $table): void {
            $table->dropColumn(['ticket_number', 'category', 'last_reply_at']);
        });
    }
};
