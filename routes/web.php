<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => 'Tablio API',
        'status' => 'ok',
    ]);
});

Route::get('/login', fn () => response()->json(['message' => 'Unauthenticated.'], 401))->name('login');
