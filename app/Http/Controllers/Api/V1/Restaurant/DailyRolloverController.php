<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Restaurant;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Restaurant;
use App\Support\Api\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Mpdf\Mpdf;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

final class DailyRolloverController extends Controller
{
    public function deleteArchivedOrders(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $rollover = DB::table('restaurant_daily_rollovers')
            ->where('restaurant_id', $restaurant->id)
            ->where('is_late_night', false)
            ->whereDate('business_date', Carbon::now()->toDateString())
            ->first();

        if (! $rollover) {
            return ApiResponse::error('You must roll over today before deleting orders.', 422);
        }

        $deleted = Order::query()
            ->where('restaurant_id', $restaurant->id)
            ->where('is_late_night', false)
            ->whereNull('archived_at')
            ->whereDate('placed_at', Carbon::now()->toDateString())
            ->where('placed_at', '<=', now())
            ->update(['archived_at' => now()]);

        return ApiResponse::success(['deleted_orders' => $deleted], 'Archived orders removed from the order list.');
    }

    public function export(Request $request, Restaurant $restaurant)
    {
        abort_unless($request->user()->canManageRestaurantById($restaurant->id), 403);

        $format = $request->string('format')->toString();
        if (! in_array($format, ['xlsx', 'pdf'], true)) {
            return ApiResponse::error('The export format must be xlsx or pdf.', 422);
        }

        $date = Carbon::now();
        $dateKey = $date->toDateString();
        $orders = Order::query()
            ->with(['payments' => fn ($query) => $query->where('status', Order::PAYMENT_STATUS_PAID)->latest('paid_at')])
            ->where('restaurant_id', $restaurant->id)
            ->whereBetween('placed_at', [$date->copy()->startOfDay(), $date->copy()->endOfDay()])
            ->orderBy('placed_at')
            ->get();

        $rows = $orders->map(fn (Order $order): array => [
            $order->customer_name ?? 'Guest',
            $order->customer_phone,
            $order->order_number,
            (float) $order->total,
            ($order->payments->first()?->paid_at ?? $order->placed_at)?->format('Y-m-d H:i:s') ?? '',
            $order->order_status,
        ])->all();

        $filename = "daily-report-{$dateKey}.{$format}";
        $response = $format === 'xlsx'
            ? $this->xlsxResponse($rows, $filename, $dateKey)
            : $this->pdfResponse($rows, $filename, $dateKey);

        DB::table('restaurant_daily_rollovers')->insertOrIgnore([
            'restaurant_id' => $restaurant->id,
            'business_date' => $dateKey,
            'rolled_over_at' => now(),
            'rolled_over_by' => $request->user()->id,
        ]);

        return $response;
    }

    private function xlsxResponse(array $rows, string $filename, string $dateKey)
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Daily Report');
        $sheet->fromArray(['Customer name', 'Phone', 'Order number', 'Paid amount', 'Payment date', 'Status'], null, 'A1');
        if ($rows !== []) {
            $sheet->fromArray($rows, null, 'A2');
        }
        foreach (range('A', 'F') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }
        $sheet->getHeaderFooter()->setOddHeader('&BDaily report - '.$dateKey);

        $writer = new Xlsx($spreadsheet);
        ob_start();
        $writer->save('php://output');
        $content = ob_get_clean();

        return response($content, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    private function pdfResponse(array $rows, string $filename, string $dateKey)
    {
        $body = collect($rows)->map(function (array $row): string {
            $cells = collect($row)->map(
                fn (mixed $value): string => '<td>'.e((string) $value).'</td>'
            )->values();
            $cells[0] = '<td><span dir="rtl">'.e((string) $row[0]).'</span></td>';

            return '<tr>'.$cells->implode('').'</tr>';
        })->implode('');
        $html = '<!doctype html><html lang="ar"><head><meta charset="utf-8"><style>
            body{font-family:dejavusans;font-size:12px}
            h1{text-align:center}table{border-collapse:collapse;width:100%;direction:ltr}
            th,td{border:1px solid #555;padding:6px;text-align:left}th{background:#eee}
            td:first-child{text-align:right}
        </style></head><body><h1>Daily report - '.e($dateKey).'</h1><table><thead><tr>
            <th>Customer name</th><th>Phone</th><th>Order number</th><th>Paid amount</th><th>Payment date</th><th>Status</th>
        </tr></thead><tbody>'.$body.'</tbody></table></body></html>';

        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4-L',
            'default_font' => 'dejavusans',
            'autoScriptToLang' => true,
            'autoLangToFont' => true,
        ]);
        $mpdf->WriteHTML($html);

        return response($mpdf->OutputBinaryData(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}
