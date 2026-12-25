<?php

declare(strict_types=1);

namespace App\Support\Storage;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class MediaStorage
{
    public function storeRestaurantLogo(UploadedFile $file, string $restaurantSlug): string
    {
        return $file->storePubliclyAs(
            'restaurants/'.$restaurantSlug.'/branding',
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function storeCategoryImage(UploadedFile $file, string $restaurantSlug): string
    {
        return $file->storePubliclyAs(
            'restaurants/'.$restaurantSlug.'/categories',
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function storePlatformLogo(UploadedFile $file): string
    {
        return $file->storePubliclyAs(
            'platform/branding',
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function storeUserAvatar(UploadedFile $file): string
    {
        return $file->storePubliclyAs(
            'users/avatars',
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function storeSupportAttachment(UploadedFile $file): string
    {
        return $file->storePubliclyAs(
            'support/attachments',
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function storeProductImage(UploadedFile $file, string $restaurantSlug, string $productSlug): string
    {
        return $file->storePubliclyAs(
            'restaurants/'.$restaurantSlug.'/products/'.$productSlug,
            $this->buildFilename($file->getClientOriginalExtension()),
            'public'
        );
    }

    public function delete(?string $path): void
    {
        if ($path !== null && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    private function buildFilename(string $extension): string
    {
        return Str::uuid()->toString().'.'.ltrim($extension, '.');
    }
}
