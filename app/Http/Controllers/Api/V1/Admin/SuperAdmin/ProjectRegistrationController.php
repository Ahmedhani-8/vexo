<?php

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\ProjectRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectRegistrationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ProjectRegistration::query()->with('restaurant:id,name,slug');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('business_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('whatsapp', 'like', "%{$search}%")
                  ->orWhere('reference_code', 'like', "%{$search}%")
                  ->orWhere('city', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($dateFilter = $request->input('date')) {
            if ($dateFilter === 'today') {
                $query->whereDate('created_at', now()->toDateString());
            } elseif ($dateFilter === 'yesterday') {
                $query->whereDate('created_at', now()->subDay()->toDateString());
            } elseif ($dateFilter === 'week') {
                $query->where('created_at', '>=', now()->subDays(7));
            } elseif ($dateFilter === 'month') {
                $query->where('created_at', '>=', now()->subDays(30));
            } else {
                $query->whereDate('created_at', $dateFilter);
            }
        }

        $perPage = max(5, min(100, (int) $request->input('per_page', 15)));
        $registrations = $query->latest('id')->paginate($perPage);

        return response()->json($registrations);
    }

    public function stats(): JsonResponse
    {
        $total = ProjectRegistration::count();
        $new = ProjectRegistration::where('status', ProjectRegistration::STATUS_NEW)->count();
        $underReview = ProjectRegistration::where('status', ProjectRegistration::STATUS_UNDER_REVIEW)->count();
        $contacted = ProjectRegistration::where('status', ProjectRegistration::STATUS_CONTACTED)->count();
        $approved = ProjectRegistration::where('status', ProjectRegistration::STATUS_APPROVED)->count();
        $rejected = ProjectRegistration::where('status', ProjectRegistration::STATUS_REJECTED)->count();
        $unreviewed = ProjectRegistration::whereNull('reviewed_at')->count();

        return response()->json([
            'total' => $total,
            'new' => $new,
            'under_review' => $underReview,
            'contacted' => $contacted,
            'approved' => $approved,
            'rejected' => $rejected,
            'unreviewed' => $unreviewed,
        ]);
    }

    public function unreadCount(): JsonResponse
    {
        $unreviewed = ProjectRegistration::whereNull('reviewed_at')->count();
        $newCount = ProjectRegistration::where('status', ProjectRegistration::STATUS_NEW)->count();
        $latest = ProjectRegistration::latest('id')->select('id', 'reference_code', 'business_name', 'full_name', 'created_at')->first();

        return response()->json([
            'unreviewed_count' => $unreviewed,
            'new_count' => $newCount,
            'latest' => $latest,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $registration = ProjectRegistration::with('restaurant:id,name,slug')->findOrFail($id);

        if (is_null($registration->reviewed_at)) {
            $registration->reviewed_at = now();
            $registration->saveQuietly();
        }

        return response()->json([
            'registration' => $registration,
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $registration = ProjectRegistration::findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', Rule::in(ProjectRegistration::STATUSES)],
        ]);

        $registration->status = $validated['status'];
        if (is_null($registration->reviewed_at)) {
            $registration->reviewed_at = now();
        }
        $registration->save();

        return response()->json([
            'success' => true,
            'message' => 'تم تحديث حالة الطلب بنجاح',
            'registration' => $registration->fresh(['restaurant:id,name,slug']),
        ]);
    }

    public function updateNotes(Request $request, int $id): JsonResponse
    {
        $registration = ProjectRegistration::findOrFail($id);

        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $registration->admin_notes = $validated['admin_notes'] ?? null;
        $registration->save();

        return response()->json([
            'success' => true,
            'message' => 'تم حفظ الملاحظات الداخلية بنجاح',
            'registration' => $registration->fresh(['restaurant:id,name,slug']),
        ]);
    }

    public function linkRestaurant(Request $request, int $id): JsonResponse
    {
        $registration = ProjectRegistration::findOrFail($id);

        $validated = $request->validate([
            'restaurant_id' => ['required', 'exists:restaurants,id'],
        ]);

        $registration->restaurant_id = $validated['restaurant_id'];
        $registration->status = ProjectRegistration::STATUS_APPROVED;
        if (is_null($registration->reviewed_at)) {
            $registration->reviewed_at = now();
        }
        $registration->save();

        return response()->json([
            'success' => true,
            'message' => 'تم ربط الطلب بالمطعم وتحديث حالته إلى تمت الموافقة',
            'registration' => $registration->fresh(['restaurant:id,name,slug']),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $registration = ProjectRegistration::findOrFail($id);
        $registration->delete();

        return response()->json([
            'success' => true,
            'message' => 'تم حذف طلب الانضمام بنجاح',
        ]);
    }
}

