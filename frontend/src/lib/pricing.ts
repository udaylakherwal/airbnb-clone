export interface LocalPriceBreakdown {
  nights: number;
  nightlyRate: number;
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  totalPrice: number;
}

export function computePriceBreakdown(
  nightlyRate: number,
  cleaningFee: number,
  nights: number
): LocalPriceBreakdown {
  const safeNights = Math.max(1, nights);
  const subtotal = Math.round(nightlyRate * safeNights * 100) / 100;
  const cleaning = Math.round(cleaningFee * 100) / 100;
  const serviceFee = Math.round(subtotal * 0.14 * 100) / 100;
  const taxes = Math.round((subtotal + cleaning) * 0.12 * 100) / 100;
  const totalPrice = Math.round((subtotal + cleaning + serviceFee + taxes) * 100) / 100;
  return {
    nights: safeNights,
    nightlyRate,
    subtotal,
    cleaningFee: cleaning,
    serviceFee,
    taxes,
    totalPrice,
  };
}
