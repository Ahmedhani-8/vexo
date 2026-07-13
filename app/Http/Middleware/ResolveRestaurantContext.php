<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\Tenancy\RestaurantContext;
use App\Support\Tenancy\RestaurantContextResolver;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ResolveRestaurantContext
{
    public function __construct(
        private readonly RestaurantContextResolver $resolver,
        private readonly RestaurantContext $context,
    ) {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $this->context->clear();

        if ($request->route('token')) {
            $table = $this->resolver->resolveByToken((string) $request->route('token'));

            if ($table !== null) {
                $this->context->setTable($table);
                $this->context->setRestaurant($table->restaurant);
            }
        }

        if ($request->user() !== null) {
            $this->context->setUser($request->user());

            if ($this->context->restaurant() === null) {
                $restaurant = $this->resolver->resolveRestaurantForUser($request->user());

                if ($restaurant !== null) {
                    $this->context->setRestaurant($restaurant);
                }
            }
        }

        return $next($request);
    }
}
