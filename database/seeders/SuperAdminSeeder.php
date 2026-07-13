<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->firstOrCreate(
            ['email' => env('TABLIO_SUPER_ADMIN_EMAIL', 'admin@tablio.test')],
            [
                'name' => env('TABLIO_SUPER_ADMIN_NAME', 'Super Admin'),
                'phone' => env('TABLIO_SUPER_ADMIN_PHONE'),
                'password' => Hash::make(env('TABLIO_SUPER_ADMIN_PASSWORD', 'password')),
                'status' => 'active',
            ]
        );

        $role = Role::query()->where('name', 'super-admin')->first();

        if ($role !== null) {
            $user->assignRole($role);
        }
    }
}
