<?php

declare(strict_types=1);

namespace App\Http\Resources\Api\V1\Restaurant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

final class DiningTableResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $currentQr = $this->qrCodes->where('token', $this->qr_token)->first();

        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'table_number' => $this->table_number,
            'name' => $this->name,
            'capacity' => $this->capacity,
            'zone' => $this->zone,
            'status' => $this->status,
            'qr_token' => $this->qr_token,
            'is_active' => (bool) $this->is_active,
            'qr_code_url' => $currentQr?->qr_image_path ? Storage::disk('public')->url($currentQr->qr_image_path) : null,
            'public_url' => $this->qr_token ? url('/q/' . $this->qr_token) : null,
        ];
    }
}
