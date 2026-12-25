<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Customer\SurpriseRecommendationRequest;
use App\Http\Resources\Api\V1\Restaurant\OfferResource;
use App\Models\Restaurant;
use App\Services\Customer\SurpriseRecommendationService;
use App\Support\Api\ApiResponse;

final class SurpriseRecommendationController extends Controller
{
    public function __construct(private readonly SurpriseRecommendationService $recommendations) {}

    public function __invoke(SurpriseRecommendationRequest $request, Restaurant $restaurant)
    {
        $candidate = $this->recommendations->recommendCandidate($restaurant, $request->validated());
        $data = $candidate === null ? null : [
            'type' => $candidate['type'],
            $candidate['type'] => $candidate['type'] === 'offer'
                ? OfferResource::make($candidate['value'])->resolve($request)
                : PublicProductResource::make($candidate['value'])->resolve($request),
        ];

        return ApiResponse::success(
            $data,
            $candidate ? 'Recommendation ready.' : 'No eligible surprise offers are currently available.'
        );
    }
}
