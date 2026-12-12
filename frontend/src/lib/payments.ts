/** Saved payment methods (display only: brand, last 4 digits, expiry). Shared by Payment methods and Checkout. */
export interface PaymentMethod {
  id: string;
  brand: 'Visa' | 'Mastercard' | 'Amex' | 'Card';
  last4: string;
  expiry: string;
  isDefault: boolean;
}

export const paymentsKey = (userId?: string) => `queue.payments.${userId}`;

export const brandOf = (digits: string): PaymentMethod['brand'] =>
  digits.startsWith('4') ? 'Visa' : /^5[1-5]/.test(digits) ? 'Mastercard' : /^3[47]/.test(digits) ? 'Amex' : 'Card';

export const brandSwatch: Record<PaymentMethod['brand'], string> = {
  Visa: 'from-[#3fa3a3] to-[#2b3a8a]',
  Mastercard: 'from-[#e8642f] to-[#a8312f]',
  Amex: 'from-[#5f9e8f] to-[#1c3a46]',
  Card: 'from-[#2a2d36] to-[#12151c]',
};

/** Validates the card form and returns a display-only method (the full number is discarded). */
export function cardFromInput(number: string, expiry: string): PaymentMethod | string {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19) return 'Enter a valid card number';
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) return 'Expiry must look like MM/YY';
  return { id: crypto.randomUUID(), brand: brandOf(digits), last4: digits.slice(-4), expiry: expiry.trim(), isDefault: false };
}
