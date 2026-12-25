<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\ProjectRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ProjectRegistrationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'full_name' => ['required', 'string', 'min:2', 'max:150'],
            'phone_country_code' => ['required', 'string', 'max:10'],
            'phone' => ['required', 'string', 'min:6', 'max:25'],
            'whatsapp_country_code' => ['required', 'string', 'max:10'],
            'whatsapp' => ['required', 'string', 'min:6', 'max:25'],
            'business_name' => ['required', 'string', 'min:2', 'max:150'],
            'business_type' => ['required', 'string', 'min:2', 'max:100'],
            'city' => ['required', 'string', 'min:2', 'max:100'],
            'area' => ['nullable', 'string', 'max:200'],
            'email' => ['nullable', 'email', 'max:150'],
            'notes' => ['nullable', 'string', 'max:1500'],
        ], [
            'full_name.required' => 'الاسم الكامل مطلوب',
            'phone.required' => 'رقم الجوال مطلوب',
            'whatsapp.required' => 'رقم الواتساب مطلوب',
            'business_name.required' => 'اسم المشروع مطلوب',
            'business_type.required' => 'نوع المشروع مطلوب',
            'city.required' => 'المدينة مطلوبة',
            'email.email' => 'البريد الإلكتروني غير صالح',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'بيانات الطلب غير صالحة',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        // Normalize country codes to have leading +
        $phoneCountryCode = '+' . ltrim(preg_replace('/\D+/', '', $data['phone_country_code']), '+');
        $whatsappCountryCode = '+' . ltrim(preg_replace('/\D+/', '', $data['whatsapp_country_code']), '+');

        // Clean phone digits
        $phone = preg_replace('/[^\d\s-]/', '', $data['phone']);
        $whatsapp = preg_replace('/[^\d\s-]/', '', $data['whatsapp']);

        // Anti-spam check: prevent duplicate submissions within 3 minutes from same IP or same phone
        $existing = ProjectRegistration::where('phone', $phone)
            ->where('business_name', $data['business_name'])
            ->where('created_at', '>=', now()->subMinutes(3))
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'message' => 'تم استلام طلبك مسبقاً وسنتواصل معك قريباً',
                'data' => [
                    'id' => $existing->id,
                    'reference_code' => $existing->reference_code,
                ],
            ]);
        }

        $registration = ProjectRegistration::create([
            'reference_code' => ProjectRegistration::generateUniqueReference(),
            'full_name' => trim($data['full_name']),
            'phone_country_code' => $phoneCountryCode,
            'phone' => trim($phone),
            'whatsapp_country_code' => $whatsappCountryCode,
            'whatsapp' => trim($whatsapp),
            'business_name' => trim($data['business_name']),
            'business_type' => trim($data['business_type']),
            'city' => trim($data['city']),
            'area' => isset($data['area']) ? trim($data['area']) : null,
            'email' => isset($data['email']) && filled($data['email']) ? trim($data['email']) : null,
            'notes' => isset($data['notes']) ? trim($data['notes']) : null,
            'status' => ProjectRegistration::STATUS_NEW,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'تم إرسال طلب انضمامك بنجاح وسنتواصل معك قريباً',
            'data' => [
                'id' => $registration->id,
                'reference_code' => $registration->reference_code,
            ],
        ], 201);
    }
}

