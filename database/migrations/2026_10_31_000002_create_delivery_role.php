<?php

declare(strict_types=1);

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $permission = Permission::query()->firstOrCreate([
            'name' => 'manage orders',
            'guard_name' => 'web',
        ]);

        Role::query()->firstOrCreate([
            'name' => 'delivery',
            'guard_name' => 'web',
        ])->syncPermissions([$permission]);
    }

    public function down(): void
    {
        Role::query()->where('name', 'delivery')->where('guard_name', 'web')->delete();
    }
};
