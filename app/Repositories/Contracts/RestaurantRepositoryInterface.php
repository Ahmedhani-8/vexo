<?php

declare(strict_types=1);

namespace App\Repositories\Contracts;

use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface RestaurantRepositoryInterface
{
    public function paginate(User $user, array $filters = []): LengthAwarePaginator;

    public function findBySlug(string $slug): ?Restaurant;

    public function find(int $id): ?Restaurant;

    public function create(array $data): Restaurant;

    public function update(Restaurant $restaurant, array $data): Restaurant;

    public function delete(Restaurant $restaurant): void;
}
