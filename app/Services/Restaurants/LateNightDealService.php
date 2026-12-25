<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\LateNightDeal;
use App\Models\Restaurant;
use Illuminate\Support\Facades\DB;

final class LateNightDealService
{
    public function list(Restaurant $restaurant)
    {
        return $restaurant->lateNightDeals()->with('product.images')->latest()->get();
    }

    public function save(Restaurant $restaurant, array $data, ?LateNightDeal $deal = null): LateNightDeal
    {
        return DB::transaction(function () use ($restaurant, $data, $deal): LateNightDeal {
            $deal ??= new LateNightDeal(['restaurant_id' => $restaurant->id]);
            abort_if($deal->exists && $deal->restaurant_id !== $restaurant->id, 404);
            $deal->fill($data);
            $deal->restaurant_id = $restaurant->id;
            if (! $deal->exists) $deal->remaining_quantity = $deal->available_quantity;
            if ($deal->exists && array_key_exists('available_quantity', $data)) {
                $sold = max(0, (int) $deal->getOriginal('available_quantity') - (int) $deal->getOriginal('remaining_quantity'));
                $deal->remaining_quantity = max(0, (int) $data['available_quantity'] - $sold);
            }
            $deal->save();
            return $deal->load('product.images');
        });
    }

    public function delete(Restaurant $restaurant, LateNightDeal $deal): void
    {
        abort_if($deal->restaurant_id !== $restaurant->id, 404);
        $deal->delete();
    }

    public function settings(Restaurant $restaurant, array $data): Restaurant
    {
        $restaurant->settings()->update($data);
        return $restaurant->load('settings');
    }
}
