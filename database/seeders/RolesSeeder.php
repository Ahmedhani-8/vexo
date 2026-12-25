<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Spatie\Permission\PermissionRegistrar;

class RolesSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $permissions = [
            'manage restaurants',
            'manage menu',
            'manage tables',
            'manage orders',
            'manage employees',
            'view reports',
            'manage system settings',
        ];

        foreach ($permissions as $permissionName) {
            Permission::query()->firstOrCreate([
                'name' => $permissionName,
                'guard_name' => 'web',
            ]);
        }

        $roles = [
            'super-admin' => array_values(array_diff($permissions, [
            ])),
            'restaurant-owner' => [
                'manage menu',
                'manage tables',
                'manage orders',
                'manage employees',
                'view reports',
            ],
            'cashier' => ['manage orders'],
            'delivery' => ['manage orders'],
        ];

        foreach ($roles as $roleName => $rolePermissions) {
            $role = Role::query()->firstOrCreate([
                'name' => $roleName,
                'guard_name' => 'web',
            ]);

            $permissionIds = Permission::query()
                ->whereIn('name', $rolePermissions)
                ->pluck('id')
                ->all();

            $role->permissions()->sync($permissionIds);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
