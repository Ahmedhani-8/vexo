<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SupportTicketController extends Controller
{
    public function __construct(
        private readonly MediaStorage $mediaStorage,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = SupportTicket::with(['restaurant', 'user', 'assignedTo']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->input('priority'));
        }

        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('restaurant_id')) {
            $query->where('restaurant_id', $request->input('restaurant_id'));
        }

        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->input('assigned_to'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('ticket_number', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('from_date')) {
            $query->whereDate('created_at', '>=', $request->input('from_date'));
        }

        if ($request->filled('to_date')) {
            $query->whereDate('created_at', '<=', $request->input('to_date'));
        }

        $tickets = $query->withCount('replies')
            ->withLastReply()
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return ApiResponse::paginate(
            $tickets->items(),
            $tickets,
            'Support tickets retrieved.'
        );
    }

    public function show(SupportTicket $supportTicket): JsonResponse
    {
        $supportTicket->load(['restaurant', 'user', 'assignedTo', 'replies.user']);

        return ApiResponse::success($supportTicket, 'Support ticket retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_id' => 'required|exists:restaurants,id',
            'subject' => 'required|string|max:255',
            'description' => 'required|string',
            'category' => 'sometimes|string|in:technical,billing,account,orders,menu,other',
            'priority' => 'sometimes|string|in:low,normal,high,urgent',
            'assigned_to' => 'nullable|exists:users,id',
        ]);

        $ticket = SupportTicket::create([
            'restaurant_id' => $validated['restaurant_id'],
            'user_id' => $request->user()->id,
            'ticket_number' => SupportTicket::generateTicketNumber(),
            'subject' => $validated['subject'],
            'description' => $validated['description'],
            'category' => $validated['category'] ?? 'other',
            'priority' => $validated['priority'] ?? 'normal',
            'assigned_to' => $validated['assigned_to'] ?? null,
            'status' => SupportTicket::STATUS_OPEN,
        ]);

        return ApiResponse::success(
            $ticket->load(['restaurant', 'user', 'assignedTo']),
            'Support ticket created.',
            201
        );
    }

    public function update(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        $validated = $request->validate([
            'subject' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'status' => 'sometimes|in:open,in_progress,waiting_for_owner,resolved,closed',
            'priority' => 'sometimes|in:low,normal,high,urgent',
            'assigned_to' => 'nullable|exists:users,id',
        ]);

        $supportTicket->update($validated);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Support ticket updated.'
        );
    }

    public function destroy(SupportTicket $supportTicket): JsonResponse
    {
        $supportTicket->delete();

        return ApiResponse::success(null, 'Support ticket deleted.');
    }

    public function resolve(SupportTicket $supportTicket): JsonResponse
    {
        $supportTicket->update([
            'status' => SupportTicket::STATUS_RESOLVED,
            'resolved_at' => now(),
        ]);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Support ticket resolved.'
        );
    }

    public function close(SupportTicket $supportTicket): JsonResponse
    {
        $supportTicket->update([
            'status' => SupportTicket::STATUS_CLOSED,
            'closed_at' => now(),
        ]);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Support ticket closed.'
        );
    }

    public function reopen(SupportTicket $supportTicket): JsonResponse
    {
        if ($supportTicket->status !== SupportTicket::STATUS_CLOSED && $supportTicket->status !== SupportTicket::STATUS_RESOLVED) {
            return ApiResponse::error('Ticket is not closed or resolved.', 422);
        }

        $supportTicket->update([
            'status' => SupportTicket::STATUS_OPEN,
            'closed_at' => null,
            'resolved_at' => null,
        ]);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Support ticket reopened.'
        );
    }

    public function reply(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        if ($supportTicket->status === SupportTicket::STATUS_CLOSED) {
            return ApiResponse::error('Cannot reply to a closed ticket.', 422);
        }

        $validated = $request->validate([
            'message' => 'required|string',
        ]);

        $reply = $supportTicket->replies()->create([
            'user_id' => $request->user()->id,
            'message' => $validated['message'],
            'is_staff_reply' => true,
        ]);

        $supportTicket->update([
            'status' => SupportTicket::STATUS_WAITING_FOR_OWNER,
            'last_reply_at' => now(),
        ]);

        return ApiResponse::success(
            $reply->load('user'),
            'Reply added.',
            201
        );
    }

    public function assign(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        $validated = $request->validate([
            'assigned_to' => 'required|exists:users,id',
        ]);

        $supportTicket->update([
            'assigned_to' => $validated['assigned_to'],
        ]);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Ticket assigned.'
        );
    }

    public function changePriority(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        $validated = $request->validate([
            'priority' => 'required|string|in:low,normal,high,urgent',
        ]);

        $supportTicket->update([
            'priority' => $validated['priority'],
        ]);

        return ApiResponse::success(
            $supportTicket->fresh(['restaurant', 'user', 'assignedTo']),
            'Priority updated.'
        );
    }

    public function unreadCount(): JsonResponse
    {
        $count = SupportTicket::where('status', SupportTicket::STATUS_OPEN)
            ->orWhere('status', SupportTicket::STATUS_IN_PROGRESS)
            ->count();

        return ApiResponse::success(['unread_count' => $count], 'Unread count retrieved.');
    }
}
