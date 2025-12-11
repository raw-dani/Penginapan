/**
 * Format currency amount to Indonesian Rupiah format
 * @param amount - The amount to format
 * @returns Formatted currency string (e.g., "Rp 1.050.000")
 */
export const formatCurrency = (amount: number | string): string => {
  if (amount === null || amount === undefined) return 'Rp 0';

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) return 'Rp 0';

  // Use Indonesian locale for proper formatting with dots as thousand separators
  return `Rp ${numAmount.toLocaleString('id-ID')}`;
};

/**
 * Format currency amount without the "Rp" prefix
 * @param amount - The amount to format
 * @returns Formatted number string (e.g., "1.050.000")
 */
export const formatCurrencyNumber = (amount: number | string): string => {
  if (amount === null || amount === undefined) return '0';

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) return '0';

  // Use Indonesian locale for proper formatting with dots as thousand separators
  return numAmount.toLocaleString('id-ID');
};