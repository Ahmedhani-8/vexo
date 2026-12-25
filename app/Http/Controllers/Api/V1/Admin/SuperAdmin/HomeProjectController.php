<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\Role;
use App\Models\User;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class HomeProjectController extends Controller
{
    public function __construct(private readonly MediaStorage $mediaStorage)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Restaurant::query()
            ->homeProjects()
            ->with('owner:id,name,email,phone')
            ->withCount(['products', 'orders']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('city', 'like', "%{$search}%")
                  ->orWhereHas('owner', function ($oq) use ($search) {
                      $oq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        if ($status = $request->input('status')) {
            if ($status === 'active') {
                $query->where('is_active', true);
            } elseif ($status === 'suspended') {
                $query->where('is_active', false);
            }
        }

        $projects = $query->latest('id')->paginate(min(max($request->integer('per_page', 15), 1), 100));

        $projects->getCollection()->transform(function (Restaurant $project) {
            $project->setAttribute('products_count', (int) $project->products_count);
            $project->setAttribute('orders_count', (int) $project->orders_count);
            $project->setAttribute('logo_url', $project->logo_url);

            return $project;
        });

        return ApiResponse::paginate($projects->items(), $projects, 'Home projects retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'unique:restaurants,slug'],
            'description' => ['nullable', 'string', 'max:1000'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
            'logo' => ['nullable', 'image', 'max:4096'],
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_email' => ['required', 'email', 'unique:users,email'],
            'owner_password' => ['required', 'string', 'min:6'],
        ]);

        $logoPath = null;
        if ($request->hasFile('logo')) {
            $logoPath = $this->mediaStorage->storeRestaurantLogo($request->file('logo'), $validated['slug']);
        }

        $project = DB::transaction(function () use ($validated, $logoPath) {
            $owner = User::create([
                'name' => $validated['owner_name'],
                'email' => $validated['owner_email'],
                'password' => Hash::make($validated['owner_password']),
                'phone' => $validated['phone'] ?? null,
                'status' => 'active',
            ]);

            $role = Role::query()->firstOrCreate(['name' => 'home-project-owner', 'guard_name' => 'web']);
            $owner->syncRoles([$role]);

            $restaurant = Restaurant::create([
                'owner_user_id' => $owner->id,
                'type' => Restaurant::TYPE_HOME_PROJECT,
                'name' => $validated['name'],
                'slug' => $validated['slug'],
                'description' => $validated['description'] ?? null,
                'logo_path' => $logoPath,
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'address' => $validated['address'] ?? null,
                'city' => $validated['city'] ?? null,
                'country' => $validated['country'] ?? 'فلسطين',
                'currency' => 'ILS',
                'is_active' => $validated['is_active'] ?? true,
            ]);

            RestaurantSetting::create([
                'restaurant_id' => $restaurant->id,
                'accept_orders' => true,
                'accept_payments' => true,
                'enable_delivery' => true,
                'enable_takeaway' => false,
                'enable_dine_in' => false,
                'delivery_payment_cash_enabled' => true,
                'delivery_payment_online_enabled' => true,
            ]);

            return $restaurant;
        });

        return ApiResponse::success(
            ['project' => $project->load(['owner', 'settings'])],
            'تم إنشاء المشروع المنزلي وحساب المالك بنجاح',
            201
        );
    }

    public function show(int $id): JsonResponse
    {
        $project = Restaurant::query()
            ->homeProjects()
            ->with(['owner', 'settings', 'deliveryZones'])
            ->withCount(['products', 'orders'])
            ->findOrFail($id);

        return ApiResponse::success(['project' => $project], 'Home project retrieved.');
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $project = Restaurant::query()->homeProjects()->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', "unique:restaurants,slug,{$project->id}"],
            'description' => ['nullable', 'string', 'max:1000'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
            'logo' => ['nullable', 'image', 'max:4096'],
        ]);

        unset($validated['logo']);

        if ($request->hasFile('logo')) {
            $newLogoPath = $this->mediaStorage->storeRestaurantLogo($request->file('logo'), $validated['slug']);
            $this->mediaStorage->delete($project->logo_path);
            $validated['logo_path'] = $newLogoPath;
        }

        $project->update($validated);

        return ApiResponse::success(
            ['project' => $project->fresh(['owner', 'settings'])],
            'تم تحديث بيانات المشروع المنزلي بنجاح'
        );
    }

    public function suspend(int $id): JsonResponse
    {
        $project = Restaurant::query()->homeProjects()->findOrFail($id);
        $project->update(['is_active' => false]);

        return ApiResponse::success(['project' => $project], 'تم إيقاف المشروع المنزلي بنجاح');
    }

    public function activate(int $id): JsonResponse
    {
        $project = Restaurant::query()->homeProjects()->findOrFail($id);
        $project->update(['is_active' => true]);

        return ApiResponse::success(['project' => $project], 'تم تفعيل المشروع المنزلي بنجاح');
    }

    public function destroy(int $id): JsonResponse
    {
        $project = Restaurant::query()->homeProjects()->with('products.images')->findOrFail($id);

        if ($project->orders()->exists()) {
            return ApiResponse::error(
                'لا يمكن حذف المشروع لوجود طلبات تاريخية مرتبطة به. استخدم خيار الإيقاف بدلاً من الحذف.',
                422
            );
        }

        DB::transaction(function () use ($project) {
            foreach ($project->products as $product) {
                foreach ($product->images as $image) {
                    $this->mediaStorage->delete($image->path);
                    $image->delete();
                }

                $product->delete();
            }

            $project->settings()->delete();
            $project->deliveryZones()->delete();

            $owner = $project->owner;
            $project->delete();

            if ($owner !== null) {
                $owner->delete();
            }
        });

        return ApiResponse::success(null, 'تم حذف المشروع المنزلي بنجاح');
    }
}
