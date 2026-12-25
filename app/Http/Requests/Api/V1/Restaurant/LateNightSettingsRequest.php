<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

final class LateNightSettingsRequest extends \App\Http\Requests\Api\ApiRequest
{
    public function rules(): array
    {
        return [
            'late_night_enabled' => ['required', 'boolean'],
            'late_night_manual_active' => ['required', 'boolean'],
        ];
    }
}
