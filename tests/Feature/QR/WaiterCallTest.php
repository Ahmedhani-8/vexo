<?php

declare(strict_types=1);

namespace Tests\Feature\QR;

use App\Models\WaiterCall;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class WaiterCallTest extends TestCase
{
    use CreatesTestData;

    public function test_qr_customer_can_call_waiter_once_per_pending_table_call(): void
    {
        $restaurant = $this->createRestaurant();
        $table = $this->createDiningTable($restaurant, ['table_number' => 7]);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/waiter-calls", [
            'table_token' => $table->qr_token,
        ])->assertOk()->assertJsonPath('data.status', WaiterCall::STATUS_PENDING);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/waiter-calls", [
            'table_token' => $table->qr_token,
        ])->assertOk();

        $this->assertDatabaseCount('waiter_calls', 1);
    }

    public function test_owner_can_view_and_serve_qr_waiter_call(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant, ['table_number' => 7]);

        $this->postJson("/api/v1/public/restaurants/{$restaurant->slug}/waiter-calls", [
            'table_token' => $table->qr_token,
        ])->assertOk();

        $this->actingAs($owner, 'web');
        $list = $this->getJson("/api/v1/restaurants/{$restaurant->slug}/cashier/waiter-calls");
        $list->assertOk()->assertJsonPath('data.0.table.table_number', 7);

        $callId = $list->json('data.0.id');
        $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/cashier/waiter-calls/{$callId}/serve")
            ->assertOk();

        $this->assertDatabaseHas('waiter_calls', [
            'id' => $callId,
            'status' => WaiterCall::STATUS_SERVED,
        ]);
    }
}
