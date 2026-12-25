<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class SuperAdminSupportTicketTest extends TestCase
{
    use CreatesTestData;

    public function test_super_admin_can_create_support_ticket(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $response = $this->postJson('/api/v1/admin/super-admin/support-tickets', [
            'restaurant_id' => $restaurant->id,
            'subject' => 'Login issue',
            'description' => 'Cannot login to the dashboard.',
            'priority' => 'high',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['subject' => 'Login issue']);

        $this->assertDatabaseHas('support_tickets', [
            'restaurant_id' => $restaurant->id,
            'subject' => 'Login issue',
            'priority' => 'high',
            'status' => 'open',
        ]);
    }

    public function test_support_ticket_includes_restaurant_data(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'subject' => 'Test ticket',
            'description' => 'Test description',
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->getJson("/api/v1/admin/super-admin/support-tickets/{$ticket->id}");

        $response->assertOk()
            ->assertJsonPath('data.restaurant.id', $restaurant->id)
            ->assertJsonPath('data.restaurant.name', $restaurant->name);
    }

    public function test_super_admin_can_reply_to_ticket(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'subject' => 'Reply test',
            'description' => 'Reply test description',
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/admin/super-admin/support-tickets/{$ticket->id}/reply", [
            'message' => 'We are looking into this.',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['message' => 'We are looking into this.']);

        $this->assertDatabaseHas('support_ticket_replies', [
            'support_ticket_id' => $ticket->id,
            'user_id' => $superAdmin->id,
            'message' => 'We are looking into this.',
            'is_staff_reply' => true,
        ]);
    }

    public function test_ticket_with_replies_shows_replies(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'subject' => 'Replies test',
            'description' => 'Replies test description',
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'status' => 'open',
            'priority' => 'medium',
        ]);

        SupportTicketReply::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $superAdmin->id,
            'message' => 'Staff reply',
            'is_staff_reply' => true,
        ]);

        $response = $this->getJson("/api/v1/admin/super-admin/support-tickets/{$ticket->id}");

        $response->assertOk()
            ->assertJsonCount(1, 'data.replies');
    }

    public function test_super_admin_can_close_ticket_with_timestamp(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);
        $restaurant = $this->createRestaurant();

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'subject' => 'Close test',
            'description' => 'Close test description',
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/admin/super-admin/support-tickets/{$ticket->id}/close");

        $response->assertOk();
        $this->assertDatabaseHas('support_tickets', [
            'id' => $ticket->id,
            'status' => 'closed',
        ]);
        $this->assertNotNull($ticket->fresh()->closed_at);
    }

    public function test_owner_cannot_access_super_admin_support_tickets(): void
    {
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);

        $response = $this->getJson('/api/v1/admin/super-admin/support-tickets');

        $response->assertStatus(403);
    }
}
