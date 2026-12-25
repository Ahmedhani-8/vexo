<?php

use App\Http\Controllers\Web\QrController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => 'Prestige API',
        'status' => 'ok',
    ]);
});

Route::get('/login', fn () => response()->json(['message' => 'Unauthenticated.'], 401))->name('login');

Route::get('/q/{token}', [QrController::class, 'show'])->name('qr.show');
