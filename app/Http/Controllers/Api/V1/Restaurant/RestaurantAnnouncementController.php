<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\AnnouncementRead;
use App\Support\Api\ApiResponse;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RestaurantAnnouncementController extends Controller
{
    public function __construct(
        private readonly RestaurantContextResolver $resolver,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->resolver->resolveRestaurantForUser($request->user());

        if (! $restaurant) {
            return ApiResponse::error('Restaurant context not found.', 404);
        }

        $userId = $request->user()->id;

        $announcements = Announcement::query()
            ->where(function ($query) use ($restaurant): void {
                $query->where('audience_type', Announcement::AUDIENCE_ALL)
                    ->orWhere(function ($q) use ($restaurant): void {
                        $q->where('audience_type', Announcement::AUDIENCE_RESTAURANTS)
                            ->whereHas('targetedRestaurants', fn ($rq) => $rq->where('restaurants.id', $restaurant->id));
                    })
                    ->orWhere(function ($q) use ($restaurant): void {
                        $q->where('audience_type', Announcement::AUDIENCE_PLANS)
                            ->whereHas('targetedPlans', function ($pq) use ($restaurant): void {
                                $pq->whereHas('subscriptions', fn ($sq) => $sq->where('restaurant_id', $restaurant->id)->where('status', 'active'));
                            });
                    });
            })
            ->where('is_active', true)
            ->where(function ($q): void {
                $q->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->withCount(['reads as is_read' => fn ($q) => $q->where('user_id', $userId)])
            ->with('reads')
            ->orderByDesc('is_pinned')
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $announcements->items(),
            $announcements,
            'Announcements retrieved.'
        );
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $restaurant = $this->resolver->resolveRestaurantForUser($request->user());

        if (! $restaurant) {
            return ApiResponse::error('Restaurant context not found.', 404);
        }

        $userId = $request->user()->id;

        $baseQuery = Announcement::query()
            ->where(function ($query) use ($restaurant): void {
                $query->where('audience_type', Announcement::AUDIENCE_ALL)
                    ->orWhere(function ($q) use ($restaurant): void {
                        $q->where('audience_type', Announcement::AUDIENCE_RESTAURANTS)
                            ->whereHas('targetedRestaurants', fn ($rq) => $rq->where('restaurants.id', $restaurant->id));
                    });
            })
            ->where('is_active', true)
            ->where(function ($q): void {
                $q->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->whereDoesntHave('reads', function ($q) use ($userId): void {
                $q->where('user_id', $userId);
            });

        $count = (clone $baseQuery)->count();

        $latestUnread = (clone $baseQuery)
            ->latest()
            ->take(5)
            ->get(['id', 'title', 'body', 'type', 'created_at']);

        return ApiResponse::success([
            'unread_count' => $count,
            'latest_unread' => $latestUnread,
        ], 'Unread announcements count retrieved.');
    }

    public function show(Announcement $announcement, Request $request): JsonResponse
    {
        $restaurant = $this->resolver->resolveRestaurantForUser($request->user());

        if (! $restaurant || ! $announcement->isVisibleToRestaurant($restaurant)) {
            return ApiResponse::error('Announcement not found.', 404);
        }

        $announcement->loadCount(['reads as is_read' => fn ($q) => $q->where('user_id', $request->user()->id)]);

        return ApiResponse::success($announcement, 'Announcement retrieved.');
    }

    public function markRead(Announcement $announcement, Request $request): JsonResponse
    {
        AnnouncementRead::updateOrCreate(
            ['announcement_id' => $announcement->id, 'user_id' => $request->user()->id],
            ['read_at' => now()]
        );

        return ApiResponse::success(null, 'Announcement marked as read.');
    }
}
