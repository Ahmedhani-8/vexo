<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use App\Models\RestaurantOffer;

return new class extends Migration
{
    public function up(): void
    {
        RestaurantOffer::query()
            ->where('is_active', true)
            ->where('include_in_surprise_me', false)
            ->update(['include_in_surprise_me' => true]);
    }

    public function down(): void
    {
        RestaurantOffer::query()
            ->where('include_in_surprise_me', true)
            ->update(['include_in_surprise_me' => false]);
    }
};
