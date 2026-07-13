<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;

final class DashboardController extends Controller
{
    public function index()
    {
        return ApiResponse::success([
            'restaurants' => Restaurant::count(),
            'orders' => Order::count(),
            'revenue' => (float) Order::where('payment_status', 'paid')->sum('total'),
        ], 'Admin dashboard summary.');
    }
}
