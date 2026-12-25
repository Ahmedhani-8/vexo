<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\Announcement;
use App\Models\Plan;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class SuperAdminAnnouncementTest extends TestCase
{
    use CreatesTestData;

    public function test_super_admin_can_create_announcement(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $response = $this->postJson('/api/v1/admin/super-admin/announcements', [
            'title' => 'System Maintenance',
            'body' => 'Scheduled maintenance on Sunday.',
            'type' => 'maintenance',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['title' => 'System Maintenance']);

        $this->assertDatabaseHas('announcements', [
            'title' => 'System Maintenance',
            'type' => 'maintenance',
            'audience_type' => 'all',
            'is_active' => true,
            'is_pinned' => false,
            'created_by' => $superAdmin->id,
        ]);
    }

    public function test_super_admin_can_create_targeted_announcement(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $response = $this->postJson('/api/v1/admin/super-admin/announcements', [
            'title' => 'Targeted Announcement',
            'body' => 'Only for this restaurant.',
            'type' => 'info',
            'audience_type' => 'restaurants',
            'restaurant_ids' => [$restaurant->id],
        ]);

        $response->assertStatus(201);

        $announcement = Announcement::where('title', 'Targeted Announcement')->first();
        $this->assertNotNull($announcement);
        $this->assertEquals('restaurants', $announcement->audience_type);
        $this->assertTrue($announcement->targetedRestaurants()->whereKey($restaurant->id)->exists());
    }

    public function test_super_admin_can_create_plan_targeted_announcement(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $plan = Plan::firstOrCreate(
            ['slug' => 'test-plan-target'],
            ['name' => 'Test Plan Target', 'price_monthly' => 29, 'price_yearly' => 290, 'max_tables' => 10, 'max_products' => 50, 'max_storage_mb' => 1000, 'max_employees' => 5, 'is_active' => true, 'sort_order' => 0]
        );

        $response = $this->postJson('/api/v1/admin/super-admin/announcements', [
            'title' => 'Plan Announcement',
            'body' => 'Only for this plan.',
            'type' => 'info',
            'audience_type' => 'plans',
            'plan_ids' => [$plan->id],
        ]);

        $response->assertStatus(201);

        $announcement = Announcement::where('title', 'Plan Announcement')->first();
        $this->assertNotNull($announcement);
        $this->assertEquals('plans', $announcement->audience_type);
        $this->assertTrue($announcement->targetedPlans()->whereKey($plan->id)->exists());
    }

    public function test_super_admin_can_toggle_announcement_active(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $announcement = Announcement::create([
            'title' => 'Toggle Test',
            'body' => 'Toggle this.',
            'type' => 'info',
            'is_active' => true,
            'created_by' => $superAdmin->id,
        ]);

        $response = $this->postJson("/api/v1/admin/super-admin/announcements/{$announcement->id}/toggle-active");

        $response->assertOk();
        $this->assertDatabaseHas('announcements', ['id' => $announcement->id, 'is_active' => false]);
    }

    public function test_super_admin_can_toggle_announcement_pinned(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $announcement = Announcement::create([
            'title' => 'Pin Test',
            'body' => 'Pin this.',
            'type' => 'info',
            'is_pinned' => false,
            'created_by' => $superAdmin->id,
        ]);

        $response = $this->postJson("/api/v1/admin/super-admin/announcements/{$announcement->id}/toggle-pinned");

        $response->assertOk();
        $this->assertDatabaseHas('announcements', ['id' => $announcement->id, 'is_pinned' => true]);
    }

    public function test_super_admin_can_mark_announcement_read(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $announcement = Announcement::create([
            'title' => 'Read Test',
            'body' => 'Read this.',
            'type' => 'info',
            'created_by' => $superAdmin->id,
        ]);

        $response = $this->postJson("/api/v1/admin/super-admin/announcements/{$announcement->id}/mark-read");

        $response->assertOk();
        $this->assertDatabaseHas('announcement_reads', [
            'announcement_id' => $announcement->id,
            'user_id' => $superAdmin->id,
        ]);
    }

    public function test_super_admin_can_filter_announcements_by_type(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        Announcement::create(['title' => 'Info', 'body' => 'Info body', 'type' => 'info', 'created_by' => $superAdmin->id]);
        Announcement::create(['title' => 'Warning', 'body' => 'Warning body', 'type' => 'warning', 'created_by' => $superAdmin->id]);

        $response = $this->getJson('/api/v1/admin/super-admin/announcements?type=info');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals('Info', $data[0]['title']);
    }

    public function test_restaurant_owner_cannot_access_super_admin_announcements(): void
    {
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);

        $response = $this->getJson('/api/v1/admin/super-admin/announcements');

        $response->assertStatus(403);
    }

    public function test_is_published_ignores_future_published_at(): void
    {
        $announcement = Announcement::create([
            'title' => 'Future',
            'body' => 'Future body',
            'type' => 'info',
            'is_active' => true,
            'published_at' => now()->addDays(7),
        ]);

        $this->assertTrue($announcement->isPublished());
    }

    public function test_is_published_respects_expiry(): void
    {
        $announcement = Announcement::create([
            'title' => 'Expired',
            'body' => 'Expired body',
            'type' => 'info',
            'is_active' => true,
            'expires_at' => now()->subDays(1),
        ]);

        $this->assertFalse($announcement->isPublished());
    }
}
