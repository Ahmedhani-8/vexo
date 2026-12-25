<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\AnnouncementRead;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AnnouncementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Announcement::with(['creator', 'targetedRestaurants', 'targetedPlans']);

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        if ($request->has('is_pinned')) {
            $query->where('is_pinned', $request->boolean('is_pinned'));
        }

        if ($request->filled('audience_type')) {
            $query->where('audience_type', $request->input('audience_type'));
        }

        $announcements = $query->latest()->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $announcements->items(),
            $announcements,
            'Announcements retrieved.'
        );
    }

    public function show(Announcement $announcement): JsonResponse
    {
        $announcement->load(['creator', 'targetedRestaurants', 'targetedPlans', 'reads']);

        return ApiResponse::success($announcement, 'Announcement retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'body' => 'required|string',
            'type' => 'required|in:info,warning,maintenance',
            'audience_type' => 'sometimes|in:all,restaurants,plans',
            'is_active' => 'sometimes|boolean',
            'is_pinned' => 'sometimes|boolean',
            'published_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after:published_at',
            'restaurant_ids' => 'nullable|array',
            'restaurant_ids.*' => 'exists:restaurants,id',
            'plan_ids' => 'nullable|array',
            'plan_ids.*' => 'exists:plans,id',
        ]);

        $announcement = Announcement::create([
            'title' => $validated['title'],
            'body' => $validated['body'],
            'type' => $validated['type'],
            'audience_type' => $validated['audience_type'] ?? Announcement::AUDIENCE_ALL,
            'is_active' => $validated['is_active'] ?? true,
            'is_pinned' => $validated['is_pinned'] ?? false,
            'published_at' => $validated['published_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        if (($validated['audience_type'] ?? Announcement::AUDIENCE_ALL) === Announcement::AUDIENCE_RESTAURANTS && ! empty($validated['restaurant_ids'])) {
            $announcement->targetedRestaurants()->sync($validated['restaurant_ids']);
        }

        if (($validated['audience_type'] ?? Announcement::AUDIENCE_ALL) === Announcement::AUDIENCE_PLANS && ! empty($validated['plan_ids'])) {
            $announcement->targetedPlans()->sync($validated['plan_ids']);
        }

        return ApiResponse::success(
            $announcement->load(['creator', 'targetedRestaurants', 'targetedPlans']),
            'Announcement created.',
            201
        );
    }

    public function update(Request $request, Announcement $announcement): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'body' => 'sometimes|string',
            'type' => 'sometimes|in:info,warning,maintenance',
            'audience_type' => 'sometimes|in:all,restaurants,plans',
            'is_active' => 'sometimes|boolean',
            'is_pinned' => 'sometimes|boolean',
            'published_at' => 'nullable|date',
            'expires_at' => 'nullable|date',
            'restaurant_ids' => 'nullable|array',
            'restaurant_ids.*' => 'exists:restaurants,id',
            'plan_ids' => 'nullable|array',
            'plan_ids.*' => 'exists:plans,id',
        ]);

        $announcement->update(collect($validated)->only([
            'title', 'body', 'type', 'audience_type', 'is_active', 'is_pinned', 'published_at', 'expires_at',
        ])->toArray());

        $audienceType = $validated['audience_type'] ?? $announcement->audience_type;

        if ($audienceType === Announcement::AUDIENCE_RESTAURANTS && array_key_exists('restaurant_ids', $validated)) {
            $announcement->targetedRestaurants()->sync($validated['restaurant_ids'] ?? []);
        }

        if ($audienceType === Announcement::AUDIENCE_PLANS && array_key_exists('plan_ids', $validated)) {
            $announcement->targetedPlans()->sync($validated['plan_ids'] ?? []);
        }

        return ApiResponse::success(
            $announcement->fresh(['creator', 'targetedRestaurants', 'targetedPlans']),
            'Announcement updated.'
        );
    }

    public function destroy(Announcement $announcement): JsonResponse
    {
        $announcement->delete();

        return ApiResponse::success(null, 'Announcement deleted.');
    }

    public function toggleActive(Announcement $announcement): JsonResponse
    {
        $announcement->update(['is_active' => ! $announcement->is_active]);

        return ApiResponse::success(
            $announcement->fresh(['creator', 'targetedRestaurants', 'targetedPlans']),
            'Announcement status toggled.'
        );
    }

    public function togglePinned(Announcement $announcement): JsonResponse
    {
        $announcement->update(['is_pinned' => ! $announcement->is_pinned]);

        return ApiResponse::success(
            $announcement->fresh(['creator', 'targetedRestaurants', 'targetedPlans']),
            'Announcement pin status toggled.'
        );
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
