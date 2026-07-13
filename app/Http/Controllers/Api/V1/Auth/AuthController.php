<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Resources\Api\V1\Restaurant\RestaurantResource;
use App\Support\Api\ApiResponse;
use App\Support\Tenancy\RestaurantContextResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

final class AuthController extends Controller
{
    public function __construct(
        private readonly RestaurantContextResolver $resolver,
    ) {
    }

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

        return ApiResponse::success($this->userPayload($request->user()), 'Authenticated.');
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

        return ApiResponse::success($this->userPayload($request->user()), 'Current user.');
    }

    private function userPayload($user): array
    {
        $restaurant = $this->resolver->resolveRestaurantForUser($user);

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'email_verified_at' => $user->email_verified_at,
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at,
            ],
            'restaurant' => $restaurant ? RestaurantResource::make($restaurant->load('settings'))->resolve(request()) : null,
            'permissions' => $user->getDirectPermissions()->pluck('name')->values()->all(),
        ];
    }
}
