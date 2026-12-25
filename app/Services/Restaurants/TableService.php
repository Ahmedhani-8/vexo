<?php

declare(strict_types=1);

namespace App\Services\Restaurants;

use App\Models\DiningTable;
use App\Models\Restaurant;
use App\Repositories\Contracts\TableRepositoryInterface;
use App\Support\Qr\QrCodeWriter;
use App\Support\Qr\QrTokenGenerator;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class TableService
{
    public function __construct(
        private readonly TableRepositoryInterface $tables,
        private readonly QrTokenGenerator $tokenGenerator,
        private readonly QrCodeWriter $qrCodeWriter,
    ) {}

    public function paginate(Restaurant $restaurant, array $filters = []): LengthAwarePaginator
    {
        return $this->tables->paginate($restaurant, $filters);
    }

    public function create(Restaurant $restaurant, array $data): DiningTable
    {
        $data['qr_token'] = $data['qr_token'] ?? $this->tokenGenerator->generate();
        $data['status'] = $data['status'] ?? 'available';

        return $this->tables->create($restaurant, $data);
    }

    public function update(DiningTable $table, array $data): DiningTable
    {
        if (empty($data['qr_token'])) {
            unset($data['qr_token']);
        }

        if (array_key_exists('is_active', $data)) {
            if (! $data['is_active']) {
                $data['status'] = 'disabled';
            } elseif ($table->status === 'disabled') {
                $data['status'] = 'available';
            }
        }

        return $this->tables->update($table, $data);
    }

    public function delete(DiningTable $table): void
    {
        $this->tables->delete($table);
    }

    public function regenerateQrCode(Restaurant $restaurant, DiningTable $table): DiningTable
    {
        $token = $this->tokenGenerator->generate();
        $table->forceFill(['qr_token' => $token])->save();

        $path = $this->qrCodeWriter->storeSvg($token, $restaurant->slug, (string) $table->table_number);

        $table->qrCodes()->create([
            'restaurant_id' => $restaurant->id,
            'token' => $token,
            'qr_image_path' => $path,
            'generated_at' => now(),
        ]);

        return $table->refresh()->load('qrCodes');
    }
}
