<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\AnnouncementRead;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;

final class AnnouncementController extends Controller
{
    public function index(Request $request)
    {
        abort_unless($request->user()->hasRole('delivery'), 403);
        $items = Announcement::query()->where('audience_type', Announcement::AUDIENCE_ALL)->where('is_active', true)->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))->withCount(['reads as is_read' => fn ($q) => $q->where('user_id', $request->user()->id)])->orderByDesc('is_pinned')->latest()->paginate($request->integer('per_page', 15));
        return ApiResponse::paginate($items->items(), $items, 'Announcements retrieved.');
    }

    public function markRead(Request $request, Announcement $announcement)
    {
        abort_unless($request->user()->hasRole('delivery'), 403);
        abort_unless($announcement->audience_type === Announcement::AUDIENCE_ALL, 404);
        AnnouncementRead::updateOrCreate(['announcement_id' => $announcement->id, 'user_id' => $request->user()->id], ['read_at' => now()]);
        return ApiResponse::success(null, 'Announcement marked as read.');
    }
}
