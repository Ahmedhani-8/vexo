<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Order;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $manual = $this->provider === 'manual_transfer' ? ($this->raw_response_json ?? []) : [];

        return [
            'id' => $this->id,
            'order_id' => $this->order_id,
            'provider' => $this->provider,
            'payment_method' => $manual['payment_method'] ?? null,
            'provider_reference' => $this->provider_reference,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'status' => $this->status,
            'paid_at' => $this->paid_at,
            'account_name' => $manual['account_name'] ?? null,
            'payment_phone' => $manual['payment_phone'] ?? null,
            'receipt_url' => $request->user() !== null && ! empty($manual['receipt_path'])
                ? route('payments.receipt', ['payment' => $this->id])
                : null,
        ];
    }
}