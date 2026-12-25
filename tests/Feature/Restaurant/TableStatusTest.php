<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class TableStatusTest extends TestCase
{
    use CreatesTestData;

    public function test_inactive_table_gets_disabled_status(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant, ['is_active' => true, 'status' => 'available', 'table_number' => 1]);

        $this->loginAs($owner);

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/tables/{$table->id}", [
            'table_number' => 1,
            'is_active' => false,
        ]);

        $response->assertStatus(200);

        $table->refresh();
        $this->assertFalse($table->is_active);
        $this->assertEquals('disabled', $table->status);
    }

    public function test_inactive_table_cannot_become_occupied(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant, ['is_active' => false, 'status' => 'disabled']);

        $this->loginAs($owner);

        $response = $this->patchJson("/api/v1/restaurants/{$restaurant->slug}/tables/{$table->id}/status", [
            'status' => 'occupied',
        ]);

        $response->assertStatus(200);

        $table->refresh();
        $this->assertEquals('disabled', $table->status);
    }

    public function test_reactivating_disabled_table_sets_available(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant, ['is_active' => false, 'status' => 'disabled', 'table_number' => 1]);

        $this->loginAs($owner);

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/tables/{$table->id}", [
            'table_number' => 1,
            'is_active' => true,
        ]);

        $response->assertStatus(200);

        $table->refresh();
        $this->assertTrue($table->is_active);
        $this->assertEquals('available', $table->status);
    }

    public function test_active_table_keeps_occupied_status_when_edited(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $table = $this->createDiningTable($restaurant, ['is_active' => true, 'status' => 'occupied', 'table_number' => 1]);

        $this->loginAs($owner);

        $response = $this->putJson("/api/v1/restaurants/{$restaurant->slug}/tables/{$table->id}", [
            'table_number' => 1,
            'is_active' => true,
        ]);

        $response->assertStatus(200);

        $table->refresh();
        $this->assertTrue($table->is_active);
        $this->assertEquals('occupied', $table->status);
    }
}
