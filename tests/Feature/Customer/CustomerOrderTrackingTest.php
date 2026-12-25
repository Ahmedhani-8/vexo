<?php

declare(strict_types=1);

namespace Tests\Feature\Customer;

use App\Models\Order;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class CustomerOrderTrackingTest extends TestCase
{
    use CreatesTestData;

    public function test_show_returns_delivery_zone_and_status_for_delivery_order(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->enableDelivery($restaurant);
        $order = $this->createReadyDeliveryOrder($restaurant);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->getJson("/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}");

        $response->assertStatus(200)
            ->assertJsonPath('data.order_type', Order::TYPE_DELIVERY)
            ->assertJsonPath('data.delivery_status', Order::DELIVERY_STATUS_PENDING)
            ->assertJsonPath('data.delivery_zone.name', $order->deliveryZone->name)
            ->assertJsonPath('data.delivery_address', '42 Delivery St')
            ->assertJsonPath('data.delivery_landmark', 'Near the fountain')
            ->assertJsonPath('data.delivery_notes', 'Ring the bell twice')
            ->assertJsonPath('data.delivery_fee', '5.00');
    }

    public function test_show_does_not_expose_driver_assignment_fields(): void
    {
        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $this->enableDelivery($restaurant);
        $order = $this->createReadyDeliveryOrder($restaurant);

        $response = $this->withHeader('X-Order-Access-Token', $this->orderAccessToken())
            ->getJson("/api/v1/public/restaurants/{$restaurant->slug}/orders/{$order->order_number}");

        $response->assertStatus(200)
            ->assertJsonMissingPath('data.driver')
            ->assertJsonMissingPath('data.driver_id');
    }
}
