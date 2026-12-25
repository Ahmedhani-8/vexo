<?php
declare(strict_types=1);
namespace App\Services\Restaurants;
use App\Models\Restaurant;
use App\Models\RestaurantOffer;
use Illuminate\Support\Facades\DB;
final class OfferService {
 public function ownerList(Restaurant $r) { return $r->offers()->with(['items.product.category','items.product.images'])->latest()->get(); }
 public function publicList(Restaurant $r) { return $r->offers()->with(['items.product.category','items.product.images'])->where('is_active',true)->get()->filter->isCurrentlyEligible()->values(); }
 public function save(Restaurant $r, array $data, ?RestaurantOffer $offer=null): RestaurantOffer { return DB::transaction(function()use($r,$data,$offer){ $items=$data['items']; unset($data['items']); $data['include_in_surprise_me'] ??= true; $offer ??= new RestaurantOffer(['restaurant_id'=>$r->id]); abort_if($offer->exists&&$offer->restaurant_id!==$r->id,404); $offer->fill($data); $offer->restaurant_id=$r->id; $offer->save(); $offer->items()->delete(); $offer->items()->createMany($items); return $offer->load(['items.product.category','items.product.images']); }); }
 public function delete(Restaurant $r, RestaurantOffer $offer): void { abort_if($offer->restaurant_id!==$r->id,404); $offer->delete(); }
}
