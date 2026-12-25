<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\ProjectRegistration;
use App\Models\Restaurant;
use App\Models\User;
use Tests\TestCase;
use Tests\Traits\CreatesTestData;

class ProjectRegistrationTest extends TestCase
{
    use CreatesTestData;

    public function test_public_user_can_submit_project_registration(): void
    {
        $payload = [
            'full_name' => 'سامر الخطيب',
            'phone_country_code' => '+970',
            'phone' => '599123456',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '599123456',
            'business_name' => 'برستيج كافيه ومطعم',
            'business_type' => 'كافيه ومطعم إيطالي',
            'city' => 'رام الله',
            'area' => 'شارع الإرسال',
            'email' => 'samer@example.com',
            'notes' => 'نود البدء بنظام إدارة الطاولات والطلبات السريعة',
        ];

        $response = $this->postJson('/api/v1/public/project-registrations', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => ['id', 'reference_code'],
            ]);

        $referenceCode = $response->json('data.reference_code');
        $this->assertStringStartsWith('PR-', $referenceCode);

        $this->assertDatabaseHas('project_registrations', [
            'reference_code' => $referenceCode,
            'full_name' => 'سامر الخطيب',
            'phone_country_code' => '+970',
            'phone' => '599123456',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '599123456',
            'business_name' => 'برستيج كافيه ومطعم',
            'business_type' => 'كافيه ومطعم إيطالي',
            'city' => 'رام الله',
            'area' => 'شارع الإرسال',
            'email' => 'samer@example.com',
            'status' => 'new',
            'reviewed_at' => null,
        ]);
    }

    public function test_public_submission_validates_required_fields(): void
    {
        $response = $this->postJson('/api/v1/public/project-registrations', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors([
                'full_name',
                'phone',
                'whatsapp',
                'business_name',
                'business_type',
                'city',
            ]);
    }

    public function test_public_submission_prevents_duplicate_spam(): void
    {
        $payload = [
            'full_name' => 'جمال عبد الله',
            'phone_country_code' => '+970',
            'phone' => '598765432',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '598765432',
            'business_name' => 'سناك تايم',
            'business_type' => 'وجبات سريعة',
            'city' => 'نابلس',
        ];

        $first = $this->postJson('/api/v1/public/project-registrations', $payload);
        $first->assertStatus(201);
        $firstId = $first->json('data.id');

        // Immediate identical second attempt
        $second = $this->postJson('/api/v1/public/project-registrations', $payload);
        $second->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $firstId);

        // Verify count didn't increase
        $this->assertEquals(1, ProjectRegistration::where('phone', '598765432')->count());
    }

    public function test_unauthenticated_or_non_superadmin_cannot_access_project_registrations(): void
    {
        $reg = ProjectRegistration::create([
            'reference_code' => 'PR-TEST01',
            'full_name' => 'عميل اختبار',
            'phone_country_code' => '+970',
            'phone' => '591111111',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '591111111',
            'business_name' => 'مطعم اختبار',
            'business_type' => 'مطعم',
            'city' => 'غزة',
            'status' => 'new',
        ]);

        // Guest access
        $this->getJson('/api/v1/admin/super-admin/project-registrations')->assertStatus(401);

        // Owner access
        $owner = $this->createRestaurantOwner();
        $this->loginAs($owner);
        $this->getJson('/api/v1/admin/super-admin/project-registrations')->assertStatus(403);
    }

    public function test_super_admin_can_list_and_filter_project_registrations(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        ProjectRegistration::create([
            'reference_code' => 'PR-ALPHA1',
            'full_name' => 'محمد سميح',
            'phone_country_code' => '+970',
            'phone' => '590000001',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '590000001',
            'business_name' => 'شاورما الملك',
            'business_type' => 'مطعم شاورما',
            'city' => 'الخليل',
            'status' => 'new',
        ]);

        ProjectRegistration::create([
            'reference_code' => 'PR-BETA02',
            'full_name' => 'عمر خالد',
            'phone_country_code' => '+962',
            'phone' => '790000002',
            'whatsapp_country_code' => '+962',
            'whatsapp' => '790000002',
            'business_name' => 'برجر لاونج',
            'business_type' => 'برجر',
            'city' => 'عمان',
            'status' => 'approved',
        ]);

        // General list
        $res = $this->getJson('/api/v1/admin/super-admin/project-registrations');
        $res->assertStatus(200)
            ->assertJsonPath('total', 2);

        // Filter by status
        $resStatus = $this->getJson('/api/v1/admin/super-admin/project-registrations?status=approved');
        $resStatus->assertStatus(200)
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.business_name', 'برجر لاونج');

        // Search by name
        $resSearch = $this->getJson('/api/v1/admin/super-admin/project-registrations?search=شاورما');
        $resSearch->assertStatus(200)
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.full_name', 'محمد سميح');
    }

    public function test_super_admin_can_view_stats_and_unread_count(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        ProjectRegistration::create([
            'reference_code' => 'PR-STAT01',
            'full_name' => 'أحمد علي',
            'phone_country_code' => '+970',
            'phone' => '593333333',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '593333333',
            'business_name' => 'بيتزا بالاس',
            'business_type' => 'بيتزا',
            'city' => 'جنين',
            'status' => 'new',
            'reviewed_at' => null,
        ]);

        $resStats = $this->getJson('/api/v1/admin/super-admin/project-registrations/stats');
        $resStats->assertStatus(200)
            ->assertJson([
                'total' => 1,
                'new' => 1,
                'unreviewed' => 1,
            ]);

        $resUnread = $this->getJson('/api/v1/admin/super-admin/project-registrations/unread-count');
        $resUnread->assertStatus(200)
            ->assertJsonPath('unreviewed_count', 1)
            ->assertJsonPath('new_count', 1)
            ->assertJsonPath('latest.reference_code', 'PR-STAT01');
    }

    public function test_viewing_registration_marks_reviewed_without_changing_status(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $reg = ProjectRegistration::create([
            'reference_code' => 'PR-SHOW01',
            'full_name' => 'فادي يوسف',
            'phone_country_code' => '+970',
            'phone' => '594444444',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '594444444',
            'business_name' => 'مخبوزات باريس',
            'business_type' => 'مخبز وحلويات',
            'city' => 'بيت لحم',
            'status' => 'new',
            'reviewed_at' => null,
        ]);

        $this->assertNull($reg->reviewed_at);
        $this->assertEquals('new', $reg->status);

        $response = $this->getJson("/api/v1/admin/super-admin/project-registrations/{$reg->id}");
        $response->assertStatus(200)
            ->assertJsonPath('registration.id', $reg->id);

        $reg->refresh();
        $this->assertNotNull($reg->reviewed_at);
        // Status remains 'new' (does NOT automatically change to approved)
        $this->assertEquals('new', $reg->status);
    }

    public function test_super_admin_can_update_status_and_notes(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $reg = ProjectRegistration::create([
            'reference_code' => 'PR-UPD01',
            'full_name' => 'ياسر خليل',
            'phone_country_code' => '+970',
            'phone' => '595555555',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '595555555',
            'business_name' => 'كافيه دي بوينت',
            'business_type' => 'مقهى',
            'city' => 'طولكرم',
            'status' => 'new',
        ]);

        // Status update
        $resStatus = $this->patchJson("/api/v1/admin/super-admin/project-registrations/{$reg->id}/status", [
            'status' => 'contacted',
        ]);
        $resStatus->assertStatus(200)
            ->assertJsonPath('registration.status', 'contacted');

        $this->assertEquals('contacted', $reg->fresh()->status);

        // Admin notes update
        $resNotes = $this->patchJson("/api/v1/admin/super-admin/project-registrations/{$reg->id}/notes", [
            'admin_notes' => 'تم الاتصال بالعميل وسيتم توقيع العقد يوم الأحد',
        ]);
        $resNotes->assertStatus(200)
            ->assertJsonPath('registration.admin_notes', 'تم الاتصال بالعميل وسيتم توقيع العقد يوم الأحد');

        $this->assertEquals('تم الاتصال بالعميل وسيتم توقيع العقد يوم الأحد', $reg->fresh()->admin_notes);
    }

    public function test_super_admin_can_link_created_restaurant(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $restaurant = $this->createRestaurant(null, [
            'name' => 'مطعم القدس الجديد',
            'slug' => 'al-quds-new',
        ]);

        $reg = ProjectRegistration::create([
            'reference_code' => 'PR-LINK01',
            'full_name' => 'طارق زياد',
            'phone_country_code' => '+970',
            'phone' => '596666666',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '596666666',
            'business_name' => 'مطعم القدس الجديد',
            'business_type' => 'مطعم شرقي',
            'city' => 'القدس',
            'status' => 'under_review',
        ]);

        $res = $this->postJson("/api/v1/admin/super-admin/project-registrations/{$reg->id}/link-restaurant", [
            'restaurant_id' => $restaurant->id,
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('registration.status', 'approved')
            ->assertJsonPath('registration.restaurant_id', $restaurant->id);

        $reg->refresh();
        $this->assertEquals('approved', $reg->status);
        $this->assertEquals($restaurant->id, $reg->restaurant_id);
    }

    public function test_super_admin_can_soft_delete_project_registration(): void
    {
        $superAdmin = $this->createSuperAdmin();
        $this->loginAs($superAdmin);

        $reg = ProjectRegistration::create([
            'reference_code' => 'PR-DEL01',
            'full_name' => 'سامي يونس',
            'phone_country_code' => '+970',
            'phone' => '597777777',
            'whatsapp_country_code' => '+970',
            'whatsapp' => '597777777',
            'business_name' => 'مطعم ومقهى المحيط',
            'business_type' => 'مأكولات بحرية',
            'city' => 'يافا',
            'status' => 'new',
        ]);

        $res = $this->deleteJson("/api/v1/admin/super-admin/project-registrations/{$reg->id}");
        $res->assertStatus(200)
            ->assertJsonPath('success', true);

        // Verify soft deleted
        $this->assertSoftDeleted('project_registrations', ['id' => $reg->id]);
        $this->assertNull(ProjectRegistration::find($reg->id));
        $this->assertNotNull(ProjectRegistration::withTrashed()->find($reg->id));
    }
}
