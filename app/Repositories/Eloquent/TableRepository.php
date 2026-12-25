<?php

declare(strict_types=1);

namespace App\Repositories\Eloquent;

use App\Models\DiningTable;
use App\Models\Restaurant;
use App\Repositories\Contracts\TableRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

final class TableRepository implements TableRepositoryInterface
{
    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        $query = DiningTable::query()
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('table_number');

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', $search)
                    ->orWhere('table_number', 'like', $search)
                    ->orWhere('status', 'like', $search)
                    ->orWhere('zone', 'like', $search);
            });
        }

        if (! empty($filters['zone'])) {
            $query->where('zone', $filters['zone']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query->with('qrCodes')->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function findForRestaurant(Restaurant $restaurant, int $id): ?DiningTable
    {
        return DiningTable::query()
            ->where('restaurant_id', $restaurant->id)
            ->find($id);
    }

    public function create(Restaurant $restaurant, array $data): DiningTable
    {
        $data['restaurant_id'] = $restaurant->id;

        return DiningTable::query()->create($data);
    }

    public function update(DiningTable $table, array $data): DiningTable
    {
        $table->fill($data)->save();

        return $table->refresh();
    }

    public function delete(DiningTable $table): void
    {
        $table->delete();
    }

    public function allForRestaurant(Restaurant $restaurant): Collection
    {
        return DiningTable::query()
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('table_number')
            ->get();
    }
}
