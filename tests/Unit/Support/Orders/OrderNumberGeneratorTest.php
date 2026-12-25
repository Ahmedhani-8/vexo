<?php

declare(strict_types=1);

namespace Tests\Unit\Support\Orders;

use App\Support\Orders\OrderNumberGenerator;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class OrderNumberGeneratorTest extends TestCase
{
    use CreatesTestData;

    public function test_generate_returns_unique_order_number(): void
    {
        $generator = app(OrderNumberGenerator::class);

        $number1 = $generator->generate();
        $number2 = $generator->generate();

        $this->assertNotEquals($number1, $number2);
    }

    public function test_generate_returns_correct_format(): void
    {
        $generator = app(OrderNumberGenerator::class);

        $number = $generator->generate();

        $this->assertMatchesRegularExpression('/^ORD-\d{8}-[A-Z0-9]{6}$/', $number);
    }

    public function test_generate_uses_current_date(): void
    {
        $generator = app(OrderNumberGenerator::class);

        $number = $generator->generate();
        $datePart = substr($number, 4, 8);

        $this->assertEquals(now()->format('Ymd'), $datePart);
    }
}
