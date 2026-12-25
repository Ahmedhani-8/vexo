<?php

declare(strict_types=1);

namespace App\Services\Customer;

use App\Models\Restaurant;
use App\Services\Restaurants\OfferService;

final class SurpriseRecommendationService
{
    public function __construct(private readonly OfferService $offers) {}

    public function recommendCandidate(Restaurant $restaurant, array $filters): ?array
    {
        abort_unless($restaurant->is_active, 404, 'Surprise Me is not available.');
        abort_unless($restaurant->settings?->enable_surprise_me, 404, 'Surprise Me is not available.');
        $offers = $this->offers->publicList($restaurant)
            ->where('include_in_surprise_me', true)
            ->values();
        return $offers->isEmpty() ? null : ['type' => 'offer', 'value' => $offers->random()];
    }
}
