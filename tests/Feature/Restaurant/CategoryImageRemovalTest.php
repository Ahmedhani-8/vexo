<?php

declare(strict_types=1);

namespace Tests\Feature\Restaurant;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class CategoryImageRemovalTest extends TestCase
{
    use CreatesTestData;

    public function test_update_category_removes_image_when_image_path_sent_as_empty_string(): void
    {
        Storage::fake('public');

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $category = $this->createCategory($restaurant, [
            'image_path' => 'restaurants/'.$restaurant->slug.'/categories/fake-image.png',
        ]);

        $this->loginAs($owner);

        $response = $this->putJson(
            "/api/v1/restaurants/{$restaurant->slug}/categories/{$category->id}",
            ['image_path' => ''],
        );

        $response->assertOk();
        $this->assertNull($response->json('data.image_path'));
        $this->assertNull($category->fresh()->image_path);
    }

    public function test_update_category_with_new_image_replaces_old(): void
    {
        Storage::fake('public');

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $oldPath = 'restaurants/'.$restaurant->slug.'/categories/old-image.png';
        $category = $this->createCategory($restaurant, [
            'image_path' => $oldPath,
        ]);

        $this->loginAs($owner);

        $file = UploadedFile::fake()->image('new-photo.jpg', 200, 200)->size(100);

        $response = $this->postJson(
            "/api/v1/restaurants/{$restaurant->slug}/categories/{$category->id}",
            [
                '_method' => 'PUT',
                'name' => $category->name,
                'slug' => $category->slug,
                'image' => $file,
            ],
        );

        $response->assertOk();
        $this->assertNotNull($response->json('data.image_path'));
        $this->assertNotEquals($oldPath, $response->json('data.image_path'));
    }

    public function test_update_category_without_image_path_leaves_image_untouched(): void
    {
        Storage::fake('public');

        $owner = $this->createRestaurantOwner();
        $restaurant = $this->createRestaurant($owner);
        $existingPath = 'restaurants/'.$restaurant->slug.'/categories/existing.png';
        $category = $this->createCategory($restaurant, [
            'image_path' => $existingPath,
        ]);

        $this->loginAs($owner);

        $response = $this->putJson(
            "/api/v1/restaurants/{$restaurant->slug}/categories/{$category->id}",
            ['name' => 'Updated Name'],
        );

        $response->assertOk();
        $this->assertEquals($existingPath, $category->fresh()->image_path);
    }
}
