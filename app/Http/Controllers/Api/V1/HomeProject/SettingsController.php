<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\HomeProject;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SettingsController extends Controller
{
    public function __construct(private readonly MediaStorage $mediaStorage)
    {
    }

    private function resolveProject(Request $request): Restaurant
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole('home-project-owner'), 403, 'Unauthorized.');

        $project = Restaurant::where('owner_user_id', $user->id)
            ->homeProjects()
            ->first();

        abort_unless($project !== null, 404, 'Home project not found.');
        abort_unless($project->is_active, 403, 'Your home project account is suspended.');

        return $project;
    }

    public function show(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        return ApiResponse::success(
            $this->payload($project->load(['owner:id,name,email,phone', 'settings', 'deliveryZones'])),
            'Home project settings retrieved.'
        );
    }

    public function update(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
            'logo' => ['nullable', 'image', 'max:4096'],
            'accept_orders' => ['sometimes', 'boolean'],
            'enable_delivery' => ['sometimes', 'boolean'],
            'minimum_delivery_order' => ['sometimes', 'numeric', 'min:0'],
            'estimated_delivery_time' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1440'],
            'delivery_payment_cash_enabled' => ['sometimes', 'boolean'],
            'delivery_payment_online_enabled' => ['sometimes', 'boolean'],
            'payment_phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'payment_bank_palestine' => ['sometimes', 'nullable', 'string', 'max:50'],
            'payment_palpay' => ['sometimes', 'nullable', 'string', 'max:50'],
            'payment_jawwal_pay' => ['sometimes', 'nullable', 'string', 'max:50'],
            'payment_bank_palestine_enabled' => ['sometimes', 'boolean'],
            'payment_palpay_enabled' => ['sometimes', 'boolean'],
            'payment_jawwal_pay_enabled' => ['sometimes', 'boolean'],
        ]);

        $settingsKeys = [
            'accept_orders', 'enable_delivery', 'minimum_delivery_order', 'estimated_delivery_time',
            'delivery_payment_cash_enabled', 'delivery_payment_online_enabled',
            'payment_phone', 'payment_bank_palestine', 'payment_palpay', 'payment_jawwal_pay',
            'payment_bank_palestine_enabled', 'payment_palpay_enabled', 'payment_jawwal_pay_enabled',
        ];

        $settings = array_intersect_key($validated, array_flip($settingsKeys));
        $projectData = array_diff_key($validated, array_flip($settingsKeys));
        unset($projectData['logo']);

        if ($request->hasFile('logo')) {
            $newLogoPath = $this->mediaStorage->storeRestaurantLogo($request->file('logo'), $project->slug);
            $this->mediaStorage->delete($project->logo_path);
            $projectData['logo_path'] = $newLogoPath;
        }

        $project->update($projectData);

        if ($settings !== []) {
            $project->settings()->updateOrCreate(
                ['restaurant_id' => $project->id],
                $settings
            );
        }

        return ApiResponse::success(
            $this->payload($project->fresh(['owner:id,name,email,phone', 'settings', 'deliveryZones'])),
            'تم حفظ إعدادات المشروع بنجاح'
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Restaurant $project): array
    {
        return [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'slug' => $project->slug,
                'description' => $project->description,
                'phone' => $project->phone,
                'email' => $project->email,
                'address' => $project->address,
                'city' => $project->city,
                'logo_url' => $project->logo_url,
                'is_active' => $project->is_active,
                'owner' => $project->owner,
                'settings' => $project->settings,
                'delivery_zones' => $project->deliveryZones,
            ],
        ];
    }
}
