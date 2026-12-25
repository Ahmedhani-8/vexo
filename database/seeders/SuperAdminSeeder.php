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
        $user = User::query()->updateOrCreate(
            ['email' => env('VEXO_SUPER_ADMIN_EMAIL', 'admin@tablio.test')],
            [
                'name' => 'Super Admin',
                'phone' => '',
                'password' => Hash::make('password'),
                'status' => 'active',
            ]
        );

        $role = Role::query()->where('name', 'super-admin')->first();

        if ($role !== null) {
            $user->syncRoles([$role]);
        }
    }
}
