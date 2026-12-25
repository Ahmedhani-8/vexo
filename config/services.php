<?php

return [
    'idempotency' => [
        'ttl_hours' => (int) env('IDEMPOTENCY_TTL_HOURS', 24),
    ],
    'payment_webhooks' => [
        'secret' => env('PAYMENT_WEBHOOK_SECRET'),
    ],
];
