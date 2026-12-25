<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\PlatformSetting;
use Illuminate\Database\Seeder;

class PlatformSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['key' => 'platform_name', 'value' => 'Prestige', 'type' => 'text', 'group' => 'general'],
            ['key' => 'support_email', 'value' => 'support@vexo.com', 'type' => 'text', 'group' => 'general'],
            ['key' => 'currency', 'value' => 'ILS', 'type' => 'text', 'group' => 'general'],
            ['key' => 'timezone', 'value' => 'Asia/Gaza', 'type' => 'text', 'group' => 'general'],
            ['key' => 'maintenance_mode', 'value' => '0', 'type' => 'boolean', 'group' => 'general'],
            ['key' => 'smtp_host', 'value' => '', 'type' => 'text', 'group' => 'smtp'],
            ['key' => 'smtp_port', 'value' => '587', 'type' => 'number', 'group' => 'smtp'],
            ['key' => 'smtp_username', 'value' => '', 'type' => 'text', 'group' => 'smtp'],
            ['key' => 'smtp_password', 'value' => '', 'type' => 'password', 'group' => 'smtp'],
            ['key' => 'smtp_encryption', 'value' => 'tls', 'type' => 'text', 'group' => 'smtp'],
            ['key' => 'storage_driver', 'value' => 'local', 'type' => 'text', 'group' => 'storage'],
            ['key' => 'stripe_key', 'value' => '', 'type' => 'text', 'group' => 'stripe'],
            ['key' => 'stripe_secret', 'value' => '', 'type' => 'password', 'group' => 'stripe'],
            ['key' => 'paypal_client_id', 'value' => '', 'type' => 'text', 'group' => 'paypal'],
        ];

        foreach ($settings as $setting) {
            PlatformSetting::updateOrCreate(
                ['key' => $setting['key']],
                $setting
            );
        }
    }
}
