<?php
declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class RestaurantOfferItem extends Model {
 protected $fillable=['restaurant_offer_id','product_id','quantity']; protected $casts=['quantity'=>'integer'];
 public function offer(): BelongsTo { return $this->belongsTo(RestaurantOffer::class,'restaurant_offer_id'); }
 public function product(): BelongsTo { return $this->belongsTo(Product::class)->withTrashed(); }
}
