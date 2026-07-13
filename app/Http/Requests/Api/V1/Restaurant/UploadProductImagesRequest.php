<?php

declare(strict_types=1);

namespace App\Http\Requests\Api\V1\Restaurant;

use App\Http\Requests\Api\ApiRequest;

final class UploadProductImagesRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'images' => ['required', 'array', 'min:1'],
            'images.*' => ['file', 'image', 'max:4096'],
        ];
    }
}
