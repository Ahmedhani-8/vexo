<?php
declare(strict_types=1);
namespace App\Http\Controllers\Api\V1\Customer;
use App\Http\Controllers\Controller; use App\Http\Resources\Api\V1\Restaurant\OfferResource; use App\Models\Restaurant; use App\Services\Restaurants\OfferService; use App\Support\Api\ApiResponse;
final class PublicOfferController extends Controller { public function __construct(private readonly OfferService $offers){} public function __invoke(Restaurant $restaurant){return ApiResponse::success(OfferResource::collection($this->offers->publicList($restaurant))->resolve(request()));} }
