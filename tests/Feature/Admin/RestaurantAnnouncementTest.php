<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\Announcement;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class RestaurantAnnouncementTest extends TestCase
{
    use CreatesTestData;

    public function test_owner_can_view_all_audience_announcements(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        Announcement::create([
            'title' => 'Global Announcement',
            'body' => 'For everyone.',
            'type' => 'info',
            'audience_type' => 'all',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals('Global Announcement', $data[0]['title']);
    }

    public function test_owner_can_view_targeted_restaurant_announcement(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $announcement = Announcement::create([
            'title' => 'Targeted Announcement',
            'body' => 'For this restaurant.',
            'type' => 'info',
            'audience_type' => 'restaurants',
            'is_active' => true,
        ]);
        $announcement->targetedRestaurants()->attach($restaurant->id);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(1, $data);
    }

    public function test_owner_cannot_view_other_restaurant_targeted_announcement(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $otherRestaurant = $this->createRestaurant();
        $this->loginAs($owner);

        $announcement = Announcement::create([
            'title' => 'Other Restaurant Only',
            'body' => 'Not for us.',
            'type' => 'info',
            'audience_type' => 'restaurants',
            'is_active' => true,
        ]);
        $announcement->targetedRestaurants()->attach($otherRestaurant->id);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(0, $data);
    }

    public function test_owner_cannot_view_inactive_announcements(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        Announcement::create([
            'title' => 'Inactive',
            'body' => 'Not active.',
            'type' => 'info',
            'audience_type' => 'all',
            'is_active' => false,
        ]);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(0, $data);
    }

    public function test_owner_can_view_announcements_with_future_published_at(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        Announcement::create([
            'title' => 'Future Published',
            'body' => 'Visible anyway.',
            'type' => 'info',
            'audience_type' => 'all',
            'is_active' => true,
            'published_at' => now()->addDays(7),
        ]);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals('Future Published', $data[0]['title']);
    }

    public function test_owner_can_mark_announcement_read(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $announcement = Announcement::create([
            'title' => 'Read Test',
            'body' => 'Read body.',
            'type' => 'info',
            'audience_type' => 'all',
            'is_active' => true,
        ]);

        $response = $this->postJson("/api/v1/announcements/{$announcement->id}/mark-read");

        $response->assertOk();
        $this->assertDatabaseHas('announcement_reads', [
            'announcement_id' => $announcement->id,
            'user_id' => $owner->id,
        ]);
    }

    public function test_unauthenticated_cannot_view_announcements(): void
    {
        $response = $this->getJson('/api/v1/announcements');

        $response->assertStatus(401);
    }

    public function test_pinned_announcements_appear_first(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        Announcement::create([
            'title' => 'Not Pinned',
            'body' => 'Regular.',
            'type' => 'info',
            'audience_type' => 'all',
            'is_active' => true,
            'is_pinned' => false,
            'created_at' => now()->subDay(),
        ]);

        Announcement::create([
            'title' => 'Pinned',
            'body' => 'Important.',
            'type' => 'warning',
            'audience_type' => 'all',
            'is_active' => true,
            'is_pinned' => true,
            'created_at' => now()->subHours(1),
        ]);

        $response = $this->getJson('/api/v1/announcements');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertEquals('Pinned', $data[0]['title']);
    }
}
