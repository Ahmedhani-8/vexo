<?php

declare(strict_types=1);

use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\EnsureRestaurantOwner;
use App\Http\Middleware\Idempotency;
use App\Http\Middleware\ResolveRestaurantContext;
use App\Http\Middleware\SuperAdmin;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Middleware\PermissionMiddleware;
use Spatie\Permission\Middleware\RoleMiddleware;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'restaurant.context' => ResolveRestaurantContext::class,
            'super.admin' => SuperAdmin::class,
            'restaurant.owner' => EnsureRestaurantOwner::class,
            'maintenance' => CheckMaintenanceMode::class,
            'idempotency' => Idempotency::class,
            'role' => RoleMiddleware::class,
            'permission' => PermissionMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (ValidationException $exception, Request $request): Response {
            if (! $request->expectsJson()) {
                return response()->json(['message' => $exception->getMessage()], $exception->status);
            }

            return response()->json([
                'message' => 'Validation failed.',
                'errors' => $exception->errors(),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        });

        $exceptions->render(function (AuthenticationException $exception, Request $request): Response {
            return response()->json([
                'message' => $exception->getMessage() ?: 'Unauthenticated.',
            ], Response::HTTP_UNAUTHORIZED);
        });

        $exceptions->render(function (AuthorizationException $exception, Request $request): Response {
            return response()->json([
                'message' => $exception->getMessage() ?: 'Forbidden.',
            ], Response::HTTP_FORBIDDEN);
        });

        $exceptions->render(function (HttpException $exception, Request $request): Response {
            return response()->json([
                'message' => config('app.debug') ? $exception->getMessage() : 'Something went wrong.',
            ], $exception->getStatusCode());
        });

        $exceptions->render(function (Throwable $exception, Request $request): Response {
            return response()->json([
                'message' => config('app.debug') ? $exception->getMessage() : 'Something went wrong.',
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        });
    })
    ->create();
