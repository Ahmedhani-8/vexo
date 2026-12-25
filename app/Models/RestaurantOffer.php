<?php
declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
final class RestaurantOffer extends Model {
 use SoftDeletes;
 protected $fillable=['restaurant_id','name','description','offer_price','is_active','is_featured','include_in_surprise_me','starts_at','ends_at'];
 protected $casts=['offer_price'=>'decimal:2','is_active'=>'boolean','is_featured'=>'boolean','include_in_surprise_me'=>'boolean','starts_at'=>'datetime','ends_at'=>'datetime'];
 public function restaurant(): BelongsTo { return $this->belongsTo(Restaurant::class); }
 public function items(): HasMany { return $this->hasMany(RestaurantOfferItem::class); }
 public function isCurrentlyEligible(): bool { return $this->is_active && ($this->starts_at===null||$this->starts_at->lte(now())) && ($this->ends_at===null||$this->ends_at->gte(now())) && $this->items->isNotEmpty() && $this->items->every(fn(RestaurantOfferItem $i)=>$i->product !== null && $i->product->deleted_at === null && $i->product->is_available && $i->product->category?->is_active); }
}
