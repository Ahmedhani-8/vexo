<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Api\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

final class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::with('roles')->whereNull('deleted_at');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('role')) {
            $query->role($request->input('role'));
        }

        $users = $query->latest()->paginate($request->integer('per_page', 15));

        $items = collect($users->items())->map(function (User $user): array {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'email_verified_at' => $user->email_verified_at,
                'status' => $user->status,
                'roles' => $user->getRoleNames()->values()->all(),
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at,
            ];
        })->all();

        return ApiResponse::paginate(
            $items,
            $users,
            'Users retrieved.'
        );
    }

    public function show(int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $user->load(['ownedRestaurants']);

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'email_verified_at' => $user->email_verified_at,
            'status' => $user->status,
            'roles' => $user->getRoleNames()->values()->all(),
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ], 'User retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'status' => 'active',
        ]);
        $user->assignRole('delivery');

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'roles' => $user->getRoleNames()->values()->all(),
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ], 'Delivery user created.', 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:users,email,'.$user->id,
        ]);

        $user->update($validated);

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'email_verified_at' => $user->email_verified_at,
            'status' => $user->status,
            'roles' => $user->getRoleNames()->values()->all(),
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ], 'User updated.');
    }

    public function destroy(int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return ApiResponse::error('Cannot delete a super admin user.', 403);
        }

        $user->delete();

        return ApiResponse::success(null, 'User deleted.');
    }

    public function assignRole(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'role' => 'required|string|exists:roles,name',
        ]);

        $newRole = $validated['role'];

        if ($user->isSuperAdmin() && $newRole !== 'super-admin') {
            return ApiResponse::error('Cannot change the role of a super admin user.', 403);
        }

        $user->syncRoles([$newRole]);

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'email_verified_at' => $user->email_verified_at,
            'status' => $user->status,
            'roles' => $user->getRoleNames()->values()->all(),
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ], 'Role assigned.');
    }
}
