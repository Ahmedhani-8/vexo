<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\Restaurant;
use App\Models\User;
use App\Repositories\Contracts\RestaurantRepositoryInterface;
use App\Support\Storage\MediaStorage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;

final class RestaurantService
{
    public function __construct(
        private readonly RestaurantRepositoryInterface $restaurants,
        private readonly MediaStorage $mediaStorage,
    ) {
    }

    public function paginate(User $user, array $filters = []): LengthAwarePaginator
    {
        return $this->restaurants->paginate($user, $filters);
    }

    public function create(array $data): Restaurant
    {
        $restaurant = $this->restaurants->create(Arr::only($data, [
            'owner_user_id',
            'name',
            'slug',
            'description',
            'phone',
            'email',
            'address',
            'city',
            'country',
            'currency',
            'timezone',
            'default_locale',
            'is_active',
        ]));

        $restaurant->settings()->create([
            'locale' => $data['default_locale'] ?? 'en',
            'currency' => $data['currency'] ?? 'USD',
            'timezone' => $data['timezone'] ?? 'UTC',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'minimum_order_amount' => 0,
            'preparation_time_minutes' => 15,
            'customer_notes_enabled' => true,
            'primary_color' => '#0d9488',
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
        ]);

        if (isset($data['logo']) && $data['logo'] instanceof UploadedFile) {
            $restaurant->forceFill([
                'logo_path' => $this->mediaStorage->storeRestaurantLogo($data['logo'], $restaurant->slug),
            ])->save();
        }

        return $restaurant->refresh();
    }

    public function update(Restaurant $restaurant, array $data): Restaurant
    {
        if (isset($data['logo']) && $data['logo'] instanceof UploadedFile) {
            $this->mediaStorage->delete($restaurant->logo_path);
            $data['logo_path'] = $this->mediaStorage->storeRestaurantLogo($data['logo'], $restaurant->slug);
        }

        unset($data['logo']);

        return $this->restaurants->update($restaurant, Arr::only($data, [
            'name',
            'slug',
            'description',
            'logo_path',
            'phone',
            'email',
            'address',
            'city',
            'country',
            'currency',
            'timezone',
            'default_locale',
            'is_active',
        ]));
    }

    public function delete(Restaurant $restaurant): void
    {
        $this->restaurants->delete($restaurant);
    }
}
