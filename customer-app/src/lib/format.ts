export function formatMoney(amount: number | string, currency: string, locale = 'en'): string {
  const numericAmount = typeof amount === 'string' ? Number.parseFloat(amount) : amount;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(numericAmount) ? 0 : numericAmount);
}
