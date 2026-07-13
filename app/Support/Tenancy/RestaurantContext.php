<?php

declare(strict_types=1);

namespace App\Support\Tenancy;

use App\Models\DiningTable;
use App\Models\Restaurant;
use Illuminate\Contracts\Auth\Authenticatable;

final class RestaurantContext
{
    private ?Restaurant $restaurant = null;

    private ?DiningTable $table = null;

    private ?Authenticatable $user = null;

    public function restaurant(): ?Restaurant
    {
        return $this->restaurant;
    }

    public function table(): ?DiningTable
    {
        return $this->table;
    }

    public function user(): ?Authenticatable
    {
        return $this->user;
    }

    public function setRestaurant(?Restaurant $restaurant): void
    {
        $this->restaurant = $restaurant;
    }

    public function setTable(?DiningTable $table): void
    {
        $this->table = $table;
    }

    public function setUser(?Authenticatable $user): void
    {
        $this->user = $user;
    }

    public function clear(): void
    {
        $this->restaurant = null;
        $this->table = null;
        $this->user = null;
    }
}
