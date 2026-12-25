<?php
declare(strict_types=1);
namespace App\Http\Resources\Api\V1\Restaurant;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
final class OfferResource extends JsonResource {
 public function toArray(Request $request): array { return ['id'=>$this->id,'name'=>$this->name,'description'=>$this->description,'offer_price'=>$this->offer_price,'is_active'=>(bool)$this->is_active,'is_featured'=>(bool)$this->is_featured,'include_in_surprise_me'=>(bool)$this->include_in_surprise_me,'starts_at'=>$this->starts_at?->toIso8601String(),'ends_at'=>$this->ends_at?->toIso8601String(),'items'=>$this->items->map(function($i){$image=$i->product?->images?->firstWhere('is_primary',true) ?? $i->product?->images?->first();return ['product_id'=>$i->product_id,'product_name'=>$i->product?->name,'quantity'=>$i->quantity,'unit_price'=>$i->product?->price,'image_url'=>$image ? asset('storage/'.$image->path) : null];})->values()]; }
}
