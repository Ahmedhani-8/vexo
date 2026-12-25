<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class OwnerSupportTicketTest extends TestCase
{
    use CreatesTestData;

    public function test_owner_can_list_own_tickets(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'My ticket',
            'description' => 'Test',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/support");

        $response->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_owner_cannot_see_other_restaurant_tickets(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->loginAs($ownerA);

        SupportTicket::create([
            'restaurant_id' => $restaurantB->id,
            'user_id' => $ownerB->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Owner B ticket',
            'description' => 'Secret',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantA->slug}/support");

        $response->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_owner_can_create_ticket(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/support", [
            'subject' => 'Login issue',
            'description' => 'Cannot login.',
            'category' => 'technical',
            'priority' => 'high',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['subject' => 'Login issue']);

        $this->assertDatabaseHas('support_tickets', [
            'restaurant_id' => $restaurant->id,
            'subject' => 'Login issue',
        ]);
    }

    public function test_owner_can_view_own_ticket_detail(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Detail test',
            'description' => 'Test desc',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/support/{$ticket->id}");

        $response->assertOk()
            ->assertJsonPath('data.subject', 'Detail test');
    }

    public function test_owner_cannot_view_other_restaurant_ticket(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->loginAs($ownerA);

        $ticketB = SupportTicket::create([
            'restaurant_id' => $restaurantB->id,
            'user_id' => $ownerB->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Owner B detail',
            'description' => 'Secret',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantA->slug}/support/{$ticketB->id}");

        $response->assertStatus(404);
    }

    public function test_owner_can_reply_to_own_ticket(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Reply test',
            'description' => 'Test',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/support/{$ticket->id}/reply", [
            'message' => 'Please help.',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['message' => 'Please help.']);

        $this->assertDatabaseHas('support_ticket_replies', [
            'support_ticket_id' => $ticket->id,
            'message' => 'Please help.',
            'is_staff_reply' => false,
        ]);
    }

    public function test_owner_cannot_reply_to_other_restaurant_ticket(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->loginAs($ownerA);

        $ticketB = SupportTicket::create([
            'restaurant_id' => $restaurantB->id,
            'user_id' => $ownerB->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Cross-tenant reply',
            'description' => 'Secret',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/restaurants/{$restaurantA->slug}/support/{$ticketB->id}/reply", [
            'message' => 'Hacked',
        ]);

        $response->assertStatus(404);
    }

    public function test_owner_can_close_own_ticket(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($owner);

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Close test',
            'description' => 'Test',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/restaurants/{$restaurant->slug}/support/{$ticket->id}/close");

        $response->assertOk();
        $this->assertDatabaseHas('support_tickets', [
            'id' => $ticket->id,
            'status' => 'closed',
        ]);
    }

    public function test_owner_cannot_close_other_restaurant_ticket(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $this->loginAs($ownerA);

        $ticketB = SupportTicket::create([
            'restaurant_id' => $restaurantB->id,
            'user_id' => $ownerB->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'Cross-tenant close',
            'description' => 'Secret',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        $response = $this->postJson("/api/v1/restaurants/{$restaurantA->slug}/support/{$ticketB->id}/close");

        $response->assertStatus(404);
    }

    public function test_owner_unread_count_only_for_own_restaurant(): void
    {
        $ownerA = $this->createRestaurantOwner();
        $restaurantA = $this->createRestaurant($ownerA);

        $ownerB = $this->createRestaurantOwner();
        $restaurantB = $this->createRestaurant($ownerB);

        $superAdmin = $this->createSuperAdmin();

        $this->loginAs($ownerA);

        $ticketA = SupportTicket::create([
            'restaurant_id' => $restaurantA->id,
            'user_id' => $ownerA->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'A ticket',
            'description' => 'Test',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        SupportTicketReply::create([
            'support_ticket_id' => $ticketA->id,
            'user_id' => $superAdmin->id,
            'message' => 'Staff reply',
            'is_staff_reply' => true,
        ]);

        $ticketB = SupportTicket::create([
            'restaurant_id' => $restaurantB->id,
            'user_id' => $ownerB->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => 'B ticket',
            'description' => 'Test',
            'status' => 'open',
            'priority' => 'medium',
        ]);

        SupportTicketReply::create([
            'support_ticket_id' => $ticketB->id,
            'user_id' => $superAdmin->id,
            'message' => 'Staff reply B',
            'is_staff_reply' => true,
        ]);

        $response = $this->getJson("/api/v1/restaurants/{$restaurantA->slug}/support/unread-count");

        $response->assertOk()
            ->assertJsonPath('data.unread_count', 1);
    }

    public function test_unauthenticated_cannot_access_owner_support(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/support");

        $response->assertStatus(401);
    }

    public function test_super_admin_can_access_owner_support_routes(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->loginAs($superAdmin);

        $response = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/support");

        $response->assertOk();
    }
}
