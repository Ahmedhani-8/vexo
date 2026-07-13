<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Restaurant\StoreProductRequest;
use App\Http\Requests\Api\V1\Restaurant\UpdateProductRequest;
use App\Http\Requests\Api\V1\Restaurant\UploadProductImagesRequest;
use App\Http\Resources\Api\V1\Restaurant\ProductResource;
use App\Models\Product;
use App\Models\Restaurant;
use App\Services\Restaurants\ProductService;
use App\Support\Api\ApiResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ProductController extends Controller
{
    public function __construct(private readonly ProductService $products)
    {
    }

    public function index(Request $request, Restaurant $restaurant)
    {
        $this->authorize('viewAny', Product::class);

        $products = $this->products->paginate($restaurant, $request->only([
            'search', 'category_id', 'is_available', 'is_featured', 'sort', 'per_page',
        ]));

        return ApiResponse::paginate(
            ProductResource::collection($products)->resolve($request),
            $products,
            'Products retrieved.'
        );
    }

    public function store(StoreProductRequest $request, Restaurant $restaurant)
    {
        $this->authorize('create', [Product::class, $restaurant]);

        $product = $this->products->create($restaurant, $request->validated());

        return ApiResponse::success(
            ProductResource::make($product->load(['category', 'images'])),
            'Product created.',
            Response::HTTP_CREATED
        );
    }

    public function show(Restaurant $restaurant, Product $product)
    {
        $this->authorize('view', $product);

        return ApiResponse::success(
            ProductResource::make($product->load(['category', 'images'])),
            'Product retrieved.'
        );
    }

    public function update(UpdateProductRequest $request, Restaurant $restaurant, Product $product)
    {
        $this->authorize('update', $product);

        $product = $this->products->update($product, $request->validated());

        return ApiResponse::success(
            ProductResource::make($product->load(['category', 'images'])),
            'Product updated.'
        );
    }

    public function destroy(Restaurant $restaurant, Product $product)
    {
        $this->authorize('delete', $product);

        $this->products->delete($product);

        return ApiResponse::success(null, 'Product deleted.');
    }

    public function duplicate(Restaurant $restaurant, Product $product)
    {
        $this->authorize('create', [Product::class, $restaurant]);

        $newProduct = $this->products->duplicate($product);

        return ApiResponse::success(
            ProductResource::make($newProduct),
            'Product duplicated.',
            Response::HTTP_CREATED
        );
    }

    public function storeImages(UploadProductImagesRequest $request, Restaurant $restaurant, Product $product)
    {
        $this->authorize('uploadImages', $product);

        $product = $this->products->uploadImages($product->loadMissing('restaurant', 'images'), $request->file('images', []));

        return ApiResponse::success(
            ProductResource::make($product->load(['category', 'images'])),
            'Product images uploaded.'
        );
    }

    public function destroyImage(Restaurant $restaurant, Product $product, int $image)
    {
        $this->authorize('uploadImages', $product);

        $this->products->removeImage($product->loadMissing('images'), $image);

        return ApiResponse::success(null, 'Product image deleted.');
    }
}
