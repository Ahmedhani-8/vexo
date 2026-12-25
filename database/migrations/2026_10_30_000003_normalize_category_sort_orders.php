<?php

declare(strict_types=1);

use App\Models\Category;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function (): void {
            Category::query()
                ->orderBy('restaurant_id')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->groupBy('restaurant_id')
                ->each(function ($categories): void {
                    foreach ($categories->values() as $index => $category) {
                        $category->updateQuietly(['sort_order' => $index + 1]);
                    }
                });
        });
    }

    public function down(): void
    {
    }
};
