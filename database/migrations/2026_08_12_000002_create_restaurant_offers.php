<?php
declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::create('restaurant_offers', function(Blueprint $t): void { $t->id(); $t->foreignId('restaurant_id')->constrained()->cascadeOnDelete(); $t->string('name'); $t->text('description')->nullable(); $t->decimal('offer_price',10,2); $t->boolean('is_active')->default(true); $t->boolean('is_featured')->default(false); $t->boolean('include_in_surprise_me')->default(false); $t->timestamp('starts_at')->nullable(); $t->timestamp('ends_at')->nullable(); $t->timestamps(); $t->softDeletes(); $t->index(['restaurant_id','is_active']); });
  Schema::create('restaurant_offer_items', function(Blueprint $t): void { $t->id(); $t->foreignId('restaurant_offer_id')->constrained()->cascadeOnDelete(); $t->foreignId('product_id')->constrained()->restrictOnDelete(); $t->unsignedInteger('quantity'); $t->timestamps(); $t->unique(['restaurant_offer_id','product_id']); });
  Schema::table('restaurant_settings', fn(Blueprint $t) => $t->boolean('enable_offers')->default(false)->after('enable_surprise_me'));
  Schema::table('order_items', function(Blueprint $t): void { $t->foreignId('restaurant_offer_id')->nullable()->after('product_id')->constrained('restaurant_offers')->nullOnDelete(); $t->string('offer_name_snapshot')->nullable()->after('product_name_snapshot'); $t->json('offer_items_snapshot')->nullable()->after('offer_name_snapshot'); });
 }
 public function down(): void { Schema::table('order_items', function(Blueprint $t): void { $t->dropConstrainedForeignId('restaurant_offer_id'); $t->dropColumn(['offer_name_snapshot','offer_items_snapshot']); }); Schema::table('restaurant_settings', fn(Blueprint $t) => $t->dropColumn('enable_offers')); Schema::dropIfExists('restaurant_offer_items'); Schema::dropIfExists('restaurant_offers'); }
};
