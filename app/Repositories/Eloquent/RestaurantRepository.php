<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\Restaurant;
use App\Models\User;
use App\Repositories\Contracts\RestaurantRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class RestaurantRepository implements RestaurantRepositoryInterface
{
    public function paginate(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Restaurant::query()->with('settings');

        if (! $user->hasRole('super-admin')) {
            $query->where(function ($builder) use ($user): void {
                $builder->where('owner_user_id', $user->id)
                    ->orWhereHas('employees', function ($employeeQuery) use ($user): void {
                        $employeeQuery->where('user_id', $user->id);
                    });
            });
        }

        if (! empty($filters['search'])) {
            $search = '%' . $filters['search'] . '%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', $search)
                    ->orWhere('slug', 'like', $search)
                    ->orWhere('email', 'like', $search);
            });
        }

        return $query->orderByDesc('id')->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function findBySlug(string $slug): ?Restaurant
    {
        return Restaurant::query()->with(['settings', 'categories', 'products', 'tables'])->where('slug', $slug)->first();
    }

    public function find(int $id): ?Restaurant
    {
        return Restaurant::query()->with(['settings', 'categories', 'products', 'tables'])->find($id);
    }

    public function create(array $data): Restaurant
    {
        return Restaurant::query()->create($data);
    }

    public function update(Restaurant $restaurant, array $data): Restaurant
    {
        $restaurant->fill($data)->save();

        return $restaurant->refresh();
    }

    public function delete(Restaurant $restaurant): void
    {
        $restaurant->delete();
    }
}
