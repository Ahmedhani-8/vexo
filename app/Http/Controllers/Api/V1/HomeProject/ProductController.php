<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\HomeProject;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Restaurant\ProductResource;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class ProductController extends Controller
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

    public function index(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $query = Product::where('restaurant_id', $project->id)->with('images');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->has('is_available') && $request->input('is_available') !== 'all') {
            $query->where('is_available', filter_var($request->input('is_available'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->has('in_stock') && $request->input('in_stock') !== 'all') {
            if (filter_var($request->input('in_stock'), FILTER_VALIDATE_BOOLEAN)) {
                $query->where(function ($q) {
                    $q->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0);
                });
            } else {
                $query->whereNotNull('stock_quantity')->where('stock_quantity', '<=', 0);
            }
        }

        $products = $query->orderBy('position')->latest('id')->paginate($request->integer('per_page', 20));

        return ApiResponse::paginate(
            ProductResource::collection($products)->resolve($request),
            $products,
            'Home project products retrieved.'
        );
    }

    public function store(Request $request): JsonResponse
    {
        $project = $this->resolveProject($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1500'],
            'price' => ['required', 'numeric', 'min:0'],
            'is_available' => ['nullable', 'boolean'],
            'stock_quantity' => ['nullable', 'integer', 'min:0'],
            'image' => ['nullable', 'image', 'max:4096'],
        ]);

        $defaultCategory = Category::firstOrCreate(
            ['restaurant_id' => $project->id, 'name' => 'المنتجات المنزلية'],
            ['slug' => 'home-products-' . $project->id, 'sort_order' => 1, 'is_active' => true]
        );

        $slug = Str::slug($validated['name']);
        if (empty($slug)) {
            $slug = 'product-' . Str::random(6);
        }
        $existingCount = Product::withTrashed()
            ->where('restaurant_id', $project->id)
            ->where('slug', $slug)
            ->count();
        if ($existingCount > 0) {
            $slug .= '-' . ($existingCount + 1);
        }

        $product = Product::create([
            'restaurant_id' => $project->id,
            'category_id' => $defaultCategory->id,
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'is_available' => $validated['is_available'] ?? true,
            'stock_quantity' => $validated['stock_quantity'] ?? null,
            'position' => (int) Product::where('restaurant_id', $project->id)->max('position') + 1,
        ]);

        if ($request->hasFile('image')) {
            $path = $this->mediaStorage->storeProductImage(
                $request->file('image'),
                $project->slug,
                $product->slug
            );

            ProductImage::create([
                'restaurant_id' => $project->id,
                'product_id' => $product->id,
                'path' => $path,
                'alt_text' => $product->name,
                'sort_order' => 1,
                'is_primary' => true,
            ]);
        }

        return ApiResponse::success(
            ProductResource::make($product->load('images')),
            'تمت إضافة المنتج بنجاح',
            201
        );
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $project = $this->resolveProject($request);

        $product = Product::where('restaurant_id', $project->id)
            ->with('images')
            ->findOrFail($id);

        return ApiResponse::success(ProductResource::make($product), 'Product retrieved.');
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $project = $this->resolveProject($request);

        $product = Product::where('restaurant_id', $project->id)->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1500'],
            'price' => ['required', 'numeric', 'min:0'],
            'is_available' => ['nullable', 'boolean'],
            'stock_quantity' => ['nullable', 'integer', 'min:0'],
            'image' => ['nullable', 'image', 'max:4096'],
        ]);

        $product->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'is_available' => $validated['is_available'] ?? $product->is_available,
            'stock_quantity' => array_key_exists('stock_quantity', $validated)
                ? $validated['stock_quantity']
                : $product->stock_quantity,
        ]);

        if ($request->hasFile('image')) {
            $path = $this->mediaStorage->storeProductImage(
                $request->file('image'),
                $project->slug,
                $product->slug
            );

            $primaryImage = $product->images()->where('is_primary', true)->first();
            if ($primaryImage) {
                $this->mediaStorage->delete($primaryImage->path);
                $primaryImage->update(['path' => $path, 'alt_text' => $product->name]);
            } else {
                ProductImage::create([
                    'restaurant_id' => $project->id,
                    'product_id' => $product->id,
                    'path' => $path,
                    'alt_text' => $product->name,
                    'sort_order' => 1,
                    'is_primary' => true,
                ]);
            }
        }

        return ApiResponse::success(
            ProductResource::make($product->fresh('images')),
            'تم تحديث المنتج بنجاح'
        );
    }

    public function toggleAvailability(Request $request, int $id): JsonResponse
    {
        $project = $this->resolveProject($request);

        $product = Product::where('restaurant_id', $project->id)->findOrFail($id);
        $product->is_available = !$product->is_available;
        $product->save();

        return ApiResponse::success(
            ProductResource::make($product->fresh('images')),
            $product->is_available ? 'المنتج متاح الآن للطلب' : 'تم إخفاء المنتج مؤقتاً'
        );
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $project = $this->resolveProject($request);

        $product = Product::where('restaurant_id', $project->id)->with('images')->findOrFail($id);

        foreach ($product->images as $image) {
            $this->mediaStorage->delete($image->path);
            $image->delete();
        }

        $product->delete();

        return ApiResponse::success(null, 'تم حذف المنتج بنجاح');
    }
}
