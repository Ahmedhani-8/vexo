export function formatMoney(amount: number | string, _locale = 'en'): string {
  const numericAmount = typeof amount === 'string' ? Number.parseFloat(amount) : amount;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(numericAmount) ? 0 : numericAmount);
}

export function formatEstimatedMinutes(
  min: number | null | undefined,
  max: number | null | undefined = min,
  locale: 'en' | 'ar' = 'en',
): string {
  if (min == null) {
    return '';
  }

  const unit = locale === 'ar' ? 'دقيقة' : 'min';

  if (max != null && max !== min) {
    return `${min}–${max} ${unit}`;
  }

  return locale === 'ar' ? `${min} دقيقة تقريبًا` : `Approximately ${min} min`;
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes === 0 ? `${hours} h` : `${hours} h ${remainingMinutes} min`;
}
