<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;

Artisan::command('tablio:ping', function () {
    $this->comment('Prestige is alive.');
})->purpose('Simple health command for the Prestige platform.');

Artisan::command('vexo:health', function (): void {
    try {
        DB::connection()->getPdo();
        if (! is_writable(storage_path())) {
            throw new RuntimeException('Storage directory is not writable.');
        }
        $this->info('Prestige health check passed.');
    } catch (Throwable $exception) {
        Log::critical('Scheduled production health check failed.', ['exception' => $exception]);
        $this->error($exception->getMessage());
        $this->fail(1);
    }
})->purpose('Check production database and storage health.');

Schedule::command('vexo:health')->hourly();
