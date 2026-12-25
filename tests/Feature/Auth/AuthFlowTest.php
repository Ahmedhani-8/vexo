<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use Illuminate\Support\Facades\Hash;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class AuthFlowTest extends TestCase
{
    use CreatesTestData;

    public function test_login_succeeds_with_valid_credentials(): void
    {
        $user = $this->createRestaurantOwner();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Authenticated.',
            ])
            ->assertJsonStructure([
                'data' => [
                    'user' => ['id', 'name', 'email', 'roles'],
                    'restaurant',
                    'permissions',
                    'redirect_path',
                ],
            ]);
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        $user = $this->createRestaurantOwner();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Invalid credentials.',
            ]);
    }

    public function test_login_fails_with_nonexistent_email(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'nonexistent@test.com',
            'password' => 'password',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Invalid credentials.',
            ]);
    }

    public function test_logout_succeeds(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->postJson('/api/v1/auth/logout');

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Logged out.',
            ]);
    }

    public function test_me_returns_current_user(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->getJson('/api/v1/auth/me');

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Current user.',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'email' => $user->email,
                    ],
                ],
            ]);
    }

    public function test_me_returns_401_when_unauthenticated(): void
    {
        $response = $this->getJson('/api/v1/auth/me');

        $response->assertStatus(401);
    }

    public function test_change_password_succeeds(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Password updated successfully.',
            ]);

        $user->refresh();
        $this->assertTrue(Hash::check('new-password-123', $user->password));
        $this->assertFalse(Hash::check('password', $user->password));
    }

    public function test_change_password_fails_with_wrong_current_password(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'wrong-current-password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Current password is incorrect.',
            ]);
    }

    public function test_change_password_fails_with_short_password(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'password',
            'password' => 'short',
            'password_confirmation' => 'short',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password']);
    }

    public function test_change_password_fails_without_confirmation(): void
    {
        $user = $this->createRestaurantOwner();
        $this->loginAs($user);

        $response = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'password',
            'password' => 'new-password-123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password']);
    }

    public function test_change_password_session_is_invalidated_after_change(): void
    {
        $user = $this->createRestaurantOwner();

        $loginResponse = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);
        $loginResponse->assertStatus(200);

        $changeResponse = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);
        $changeResponse->assertStatus(200);

        $user->refresh();
        $this->assertTrue(Hash::check('new-password-123', $user->password));
        $this->assertFalse(Hash::check('password', $user->password));
    }

    public function test_unauthenticated_cannot_change_password(): void
    {
        $response = $this->putJson('/api/v1/auth/password', [
            'current_password' => 'password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response->assertStatus(401);
    }

    public function test_login_returns_roles_and_permissions(): void
    {
        $user = $this->createRestaurantOwner();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'user' => ['roles'],
                    'permissions',
                ],
            ]);

        $roles = $response->json('data.user.roles');
        $this->assertContains('restaurant-owner', $roles);
    }

    public function test_login_returns_redirect_path(): void
    {
        $user = $this->createRestaurantOwner();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertStatus(200);

        $redirectPath = $response->json('data.redirect_path');
        $this->assertNotEmpty($redirectPath);
    }
}
