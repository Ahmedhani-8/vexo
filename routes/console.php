<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('tablio:ping', function () {
    $this->comment('Tablio is alive.');
})->purpose('Simple health command for the Tablio scaffold.');
