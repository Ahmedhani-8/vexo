<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\StoreTableRequest;
use App\Http\Requests\Api\V1\Restaurant\UpdateTableRequest;
use App\Http\Resources\Api\V1\Restaurant\DiningTableResource;
use App\Models\DiningTable;
use App\Models\Restaurant;
use App\Services\Restaurants\TableService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use ZipArchive;

final class TableController extends Controller
{
    public function __construct(private readonly TableService $tables) {}

    public function index(Request $request, Restaurant $restaurant)
    {
        $this->authorize('viewAny', DiningTable::class);

        $tables = $this->tables->paginate($restaurant, $request->only(['search', 'per_page']));

        return ApiResponse::paginate(
            DiningTableResource::collection($tables)->resolve($request),
            $tables,
            'Tables retrieved.'
        );
    }

    public function store(StoreTableRequest $request, Restaurant $restaurant)
    {
        $this->authorize('create', [DiningTable::class, $restaurant]);

        $table = $this->tables->create($restaurant, $request->validated());

        return ApiResponse::success(
            DiningTableResource::make($table->load('qrCodes')),
            'Table created.',
            Response::HTTP_CREATED
        );
    }

    public function show(Restaurant $restaurant, DiningTable $table)
    {
        $this->authorize('view', $table);

        return ApiResponse::success(
            DiningTableResource::make($table->load('qrCodes')),
            'Table retrieved.'
        );
    }

    public function update(UpdateTableRequest $request, Restaurant $restaurant, DiningTable $table)
    {
        $this->authorize('update', $table);

        $table = $this->tables->update($table, $request->validated());

        return ApiResponse::success(
            DiningTableResource::make($table->load('qrCodes')),
            'Table updated.'
        );
    }

    public function destroy(Restaurant $restaurant, DiningTable $table)
    {
        $this->authorize('delete', $table);

        $this->tables->delete($table);

        return ApiResponse::success(null, 'Table deleted.');
    }

    public function generateQrCode(Restaurant $restaurant, DiningTable $table)
    {
        $this->authorize('generateQrCode', $table);

        $table = $this->tables->regenerateQrCode($restaurant, $table);

        return ApiResponse::success(
            DiningTableResource::make($table),
            'QR code generated.'
        );
    }

    public function updateStatus(Request $request, Restaurant $restaurant, DiningTable $table)
    {
        $this->authorize('update', $table);

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['available', 'occupied', 'disabled'])],
        ]);

        if (! $table->is_active) {
            $validated['status'] = 'disabled';
        }

        $table = $this->tables->update($table, $validated);

        return ApiResponse::success(
            DiningTableResource::make($table->load('qrCodes')),
            'Table status updated.'
        );
    }

    public function bulkQr(Request $request, Restaurant $restaurant)
    {
        $this->authorize('viewAny', DiningTable::class);

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:dining_tables,id'],
        ]);

        $tables = DiningTable::query()
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('id', $validated['ids'])
            ->with('qrCodes')
            ->orderBy('table_number')
            ->get();

        $zipPath = tempnam(sys_get_temp_dir(), 'qr_').'.zip';
        $zip = new ZipArchive;
        $zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        foreach ($tables as $table) {
            $qrPath = $table->qrCodes->where('token', $table->qr_token)->first()?->qr_image_path;
            if ($qrPath && \Storage::disk('public')->exists($qrPath)) {
                $contents = \Storage::disk('public')->get($qrPath);
                $zip->addFromString('table-'.$table->table_number.'.svg', $contents);
            }
        }

        $zip->close();

        $filename = $restaurant->slug.'-tables-qr.zip';

        return response()->download($zipPath, $filename)->deleteFileAfterSend(true);
    }
}
