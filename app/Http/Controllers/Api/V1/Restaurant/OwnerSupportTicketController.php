<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\SupportTicket;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class OwnerSupportTicketController extends Controller
{
    public function __construct(
        private readonly MediaStorage $mediaStorage,
    ) {}

    public function index(Request $request, Restaurant $restaurant): JsonResponse
    {
        $query = SupportTicket::with(['user', 'assignedTo'])
            ->where('restaurant_id', $restaurant->id);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->input('priority'));
        }

        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('ticket_number', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%");
            });
        }

        $tickets = $query->latest()->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $tickets->items(),
            $tickets,
            'Support tickets retrieved.'
        );
    }

    public function show(Request $request, Restaurant $restaurant, int $id): JsonResponse
    {
        $ticket = SupportTicket::with(['user', 'assignedTo', 'replies.user'])
            ->where('restaurant_id', $restaurant->id)
            ->where('id', $id)
            ->first();

        if (! $ticket) {
            return ApiResponse::error('Ticket not found.', 404);
        }

        return ApiResponse::success($ticket, 'Support ticket retrieved.');
    }

    public function store(Request $request, Restaurant $restaurant): JsonResponse
    {
        $validated = $request->validate([
            'subject' => 'required|string|max:255',
            'description' => 'required|string',
            'category' => 'sometimes|string|in:technical,billing,account,orders,menu,other',
            'priority' => 'sometimes|string|in:low,normal,high,urgent',
        ]);

        $ticket = SupportTicket::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => $validated['subject'],
            'description' => $validated['description'],
            'category' => $validated['category'] ?? 'other',
            'priority' => $validated['priority'] ?? 'normal',
            'status' => SupportTicket::STATUS_OPEN,
        ]);

        return ApiResponse::success(
            $ticket->load(['restaurant', 'user']),
            'Support ticket created.',
            201
        );
    }

    public function reply(Request $request, Restaurant $restaurant, int $id): JsonResponse
    {
        $ticket = SupportTicket::where('restaurant_id', $restaurant->id)
            ->where('id', $id)
            ->first();

        if (! $ticket) {
            return ApiResponse::error('Ticket not found.', 404);
        }

        if (in_array($ticket->status, [SupportTicket::STATUS_CLOSED], true)) {
            return ApiResponse::error('Cannot reply to a closed ticket.', 422);
        }

        $validated = $request->validate([
            'message' => 'required|string',
        ]);

        $reply = $ticket->replies()->create([
            'user_id' => $request->user()->id,
            'message' => $validated['message'],
            'is_staff_reply' => false,
        ]);

        $newStatus = SupportTicket::STATUS_IN_PROGRESS;
        if ($ticket->status === SupportTicket::STATUS_OPEN) {
            $newStatus = SupportTicket::STATUS_IN_PROGRESS;
        }

        $ticket->update([
            'status' => $newStatus,
            'last_reply_at' => now(),
        ]);

        return ApiResponse::success(
            $reply->load('user'),
            'Reply added.',
            201
        );
    }

    public function close(Request $request, Restaurant $restaurant, int $id): JsonResponse
    {
        $ticket = SupportTicket::where('restaurant_id', $restaurant->id)
            ->where('id', $id)
            ->first();

        if (! $ticket) {
            return ApiResponse::error('Ticket not found.', 404);
        }

        $ticket->update([
            'status' => SupportTicket::STATUS_CLOSED,
            'closed_at' => now(),
        ]);

        return ApiResponse::success(
            $ticket->fresh(['restaurant', 'user', 'assignedTo']),
            'Support ticket closed.'
        );
    }

    public function unreadCount(Request $request, Restaurant $restaurant): JsonResponse
    {
        $count = SupportTicket::where('restaurant_id', $restaurant->id)
            ->where('status', '!=', SupportTicket::STATUS_CLOSED)
            ->whereHas('replies', function ($query) use ($request) {
                $query->where('is_staff_reply', true)
                    ->where('created_at', '>', $request->user()->last_login_at ?? now()->subDays(30));
            })
            ->count();

        return ApiResponse::success(['unread_count' => $count], 'Unread count retrieved.');
    }
}
