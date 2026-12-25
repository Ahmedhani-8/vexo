<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\StoreCategoryRequest;
use App\Http\Requests\Api\V1\Restaurant\UpdateCategoryRequest;
use App\Http\Resources\Api\V1\Restaurant\CategoryResource;
use App\Models\Category;
use App\Models\Restaurant;
use App\Services\Restaurants\CategoryService;
use App\Support\Api\ApiResponse;
use App\Support\Storage\MediaStorage;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class CategoryController extends Controller
{
    public function __construct(
        private readonly CategoryService $categories,
        private readonly MediaStorage $media,
    ) {}

    public function index(Request $request, Restaurant $restaurant)
    {
        $this->authorize('viewAny', Category::class);

        $categories = $this->categories->paginate($restaurant, $request->only(['search', 'per_page']));

        return ApiResponse::paginate(
            CategoryResource::collection($categories)->resolve($request),
            $categories,
            'Categories retrieved.'
        );
    }

    public function store(StoreCategoryRequest $request, Restaurant $restaurant)
    {
        $this->authorize('create', [Category::class, $restaurant]);

        $data = $request->validated();

        if ($request->hasFile('image')) {
            $data['image_path'] = $this->media->storeCategoryImage($request->file('image'), $restaurant->slug);
        }
        unset($data['image']);

        $category = $this->categories->create($restaurant, $data);

        return ApiResponse::success(
            CategoryResource::make($category),
            'Category created.',
            Response::HTTP_CREATED
        );
    }

    public function show(Restaurant $restaurant, Category $category)
    {
        $this->authorize('view', $category);

        return ApiResponse::success(CategoryResource::make($category), 'Category retrieved.');
    }

    public function update(UpdateCategoryRequest $request, Restaurant $restaurant, Category $category)
    {
        $this->authorize('update', $category);

        $data = $request->validated();

        if ($request->hasFile('image')) {
            $oldPath = $category->image_path;
            $data['image_path'] = $this->media->storeCategoryImage($request->file('image'), $restaurant->slug);
            if ($oldPath) {
                $this->media->delete($oldPath);
            }
        } elseif (array_key_exists('image_path', $data)) {
            $oldPath = $category->image_path;
            if ($oldPath) {
                $this->media->delete($oldPath);
            }
            $data['image_path'] = null;
        }
        unset($data['image']);

        $category = $this->categories->update($category, $data);

        return ApiResponse::success(CategoryResource::make($category), 'Category updated.');
    }

    public function destroy(Restaurant $restaurant, Category $category)
    {
        $this->authorize('delete', $category);

        $this->categories->delete($category);

        return ApiResponse::success(null, 'Category deleted.');
    }

    public function reorder(Request $request, Restaurant $restaurant)
    {
        $this->authorize('viewAny', Category::class);

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'exists:categories,id'],
            'items.*.sort_order' => ['required', 'integer', 'min:0'],
        ]);

        $this->categories->reorder($restaurant, $validated['items']);

        return ApiResponse::success(null, 'Categories reordered.');
    }
}
