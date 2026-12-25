<?php

declare(strict_types=1);

namespace Tests\Unit\Support\Orders;

use App\Models\Order;
use App\Support\Orders\OrderStatusWorkflow;
use InvalidArgumentException;
use Tests\TestCase;

class OrderStatusWorkflowTest extends TestCase
{
    private OrderStatusWorkflow $workflow;

    protected function setUp(): void
    {
        parent::setUp();
        $this->workflow = new OrderStatusWorkflow;
    }

    public function test_pending_can_transition_to_confirmed(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_PENDING, Order::STATUS_CONFIRMED);
        $this->assertTrue(true);
    }

    public function test_pending_can_transition_to_cancelled(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_PENDING, Order::STATUS_CANCELLED);
        $this->assertTrue(true);
    }

    public function test_confirmed_can_transition_to_preparing(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_CONFIRMED, Order::STATUS_PREPARING);
        $this->assertTrue(true);
    }

    public function test_confirmed_can_transition_to_cancelled(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_CONFIRMED, Order::STATUS_CANCELLED);
        $this->assertTrue(true);
    }

    public function test_preparing_can_transition_to_ready(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_PREPARING, Order::STATUS_READY);
        $this->assertTrue(true);
    }

    public function test_preparing_can_transition_to_cancelled(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_PREPARING, Order::STATUS_CANCELLED);
        $this->assertTrue(true);
    }

    public function test_ready_can_transition_to_completed(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_READY, Order::STATUS_COMPLETED);
        $this->assertTrue(true);
    }

    public function test_ready_can_transition_to_cancelled(): void
    {
        $this->workflow->assertCanTransition(Order::STATUS_READY, Order::STATUS_CANCELLED);
        $this->assertTrue(true);
    }

    public function test_completed_cannot_transition(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->workflow->assertCanTransition(Order::STATUS_COMPLETED, Order::STATUS_PENDING);
    }

    public function test_cancelled_cannot_transition(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->workflow->assertCanTransition(Order::STATUS_CANCELLED, Order::STATUS_CONFIRMED);
    }

    public function test_pending_cannot_skip_to_ready(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->workflow->assertCanTransition(Order::STATUS_PENDING, Order::STATUS_READY);
    }

    public function test_pending_cannot_skip_to_completed(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->workflow->assertCanTransition(Order::STATUS_PENDING, Order::STATUS_COMPLETED);
    }
}
