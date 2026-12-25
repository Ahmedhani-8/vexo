<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\ChangePasswordRequest;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Resources\Api\V1\Restaurant\RestaurantResource;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

final class AuthController extends Controller
{
    public function __construct(
        private readonly RestaurantContextResolver $resolver,
        private readonly MediaStorage $mediaStorage,
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
        ];

        if (! Auth::attempt($credentials, (bool) ($validated['remember'] ?? false))) {
            return ApiResponse::error('Invalid credentials.', 422);
        }

        $request->session()->regenerate();

        $user = $request->user();

        if ($user->status === 'deleted') {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return ApiResponse::error('Your account has been deactivated. Please contact support.', 403);
        }

        if ($this->isBlockedRestaurantUser($user)) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return ApiResponse::error('Your restaurant account has been suspended. Please contact support.', 403);
        }

        return ApiResponse::success($this->userPayload($user), 'Authenticated.');
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(null, 'Logged out.');
    }

    public function me(Request $request): JsonResponse
    {
        if ($request->user() === null) {
            return ApiResponse::error('Unauthenticated.', 401);
        }

        $user = $request->user();

        if ($this->isBlockedRestaurantUser($user)) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return ApiResponse::error('Your restaurant account has been suspended.', 403);
        }

        return ApiResponse::success($this->userPayload($user), 'Current user.');
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            return ApiResponse::error('Current password is incorrect.', 422);
        }

        $user->forceFill([
            'password' => Hash::make($request->input('password')),
        ])->save();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(null, 'Password updated successfully.');
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => ['required', 'file', 'image', 'mimes:png,jpg,jpeg', 'max:2048'],
        ]);

        $user = $request->user();

        if ($user->avatar_path) {
            $this->mediaStorage->delete($user->avatar_path);
        }

        $path = $this->mediaStorage->storeUserAvatar($request->file('avatar'));

        $user->update(['avatar_path' => $path]);

        return ApiResponse::success(
            ['avatar_url' => $user->fresh()->avatar_url, 'avatar_path' => $path],
            'Avatar uploaded.'
        );
    }

    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->avatar_path) {
            $this->mediaStorage->delete($user->avatar_path);
        }

        $user->update(['avatar_path' => null]);

        return ApiResponse::success(null, 'Avatar removed.');
    }

    private function userPayload($user): array
    {
        $restaurant = $this->resolver->resolveRestaurantForUser($user);
        $roles = $user->getRoleNames()->values()->all();
        $redirectPath = $this->resolveRedirectPath($roles);

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'avatar_url' => $user->avatar_url,
                'email_verified_at' => $user->email_verified_at,
                'roles' => $roles,
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at,
            ],
            'restaurant' => $restaurant ? RestaurantResource::make($restaurant->load('settings'))->resolve(request()) : null,
            'permissions' => $user->getPermissionsViaRoles()->pluck('name')->values()->all(),
            'redirect_path' => $redirectPath,
        ];
    }

    private function resolveRedirectPath(array $roles): string
    {
        if (in_array('super-admin', $roles, true)) {
            return '/dashboard';
        }

        if (in_array('home-project-owner', $roles, true)) {
            return '/home-project/dashboard';
        }

        if (in_array('restaurant-owner', $roles, true) || in_array('cashier', $roles, true)) {
            return '/dashboard';
        }

        if (in_array('delivery', $roles, true)) {
            return '/delivery/orders';
        }


        return '/dashboard';
    }

    private function isBlockedRestaurantUser($user): bool
    {
        if ($user->isSuperAdmin()) {
            return false;
        }

        if ($user->status === 'deleted') {
            return true;
        }

        if (! $user->hasRole(['restaurant-owner', 'cashier', 'home-project-owner'])) {
            return false;
        }

        $restaurant = $this->resolver->resolveRestaurantForUser($user);

        return $restaurant instanceof Restaurant && ! $restaurant->is_active;
    }
}
