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
    ) {}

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
            'currency' => 'ILS',
            'timezone' => $data['timezone'] ?? 'Asia/Gaza',
            'tax_rate' => 0,
            'service_charge_rate' => 0,
            'minimum_order_amount' => 0,
            'preparation_time_minutes' => 15,
            'customer_notes_enabled' => true,
            'primary_color' => '#FF9408',
            'accept_orders' => true,
            'accept_payments' => true,
            'working_hours' => null,
            'enable_waiter_call' => false,
            'enable_bill_request' => false,
            'enable_takeaway' => false,
            'enable_delivery' => false,
            'enable_surprise_me' => false,
            'enable_vexo_buddy' => false,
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
        } elseif (array_key_exists('logo_path', $data) && ($data['logo_path'] === '' || $data['logo_path'] === null)) {
            $this->mediaStorage->delete($restaurant->logo_path);
            $data['logo_path'] = null;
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
