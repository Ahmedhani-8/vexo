<?php
declare(strict_types=1);
namespace App\Http\Requests\Api\V1\Restaurant;
use App\Http\Requests\Api\ApiRequest;
use Illuminate\Validation\Rule;
final class OfferRequest extends ApiRequest {
 public function rules(): array { $rid=$this->route('restaurant')?->id; return ['name'=>['required','string','max:255'],'description'=>['nullable','string','max:2000'],'offer_price'=>['required','decimal:0,2','gt:0','max:99999999.99'],'is_active'=>['sometimes','boolean'],'is_featured'=>['sometimes','boolean'],'include_in_surprise_me'=>['sometimes','boolean'],'starts_at'=>['nullable','date'],'ends_at'=>['nullable','date','after_or_equal:starts_at'],'items'=>['required','array','min:1'],'items.*.product_id'=>['required','integer','distinct',Rule::exists('products','id')->where(fn($q)=>$q->where('restaurant_id',$rid)->whereNull('deleted_at'))],'items.*.quantity'=>['required','integer','min:1','max:99']]; }
}
