/**
 * Calculate duration in inclusive days and total booking cost based on plan,
 * requested sq. ft proportion (or whole space), and unit rates.
 */
export function calculateBookingQuote({
  startDate,
  endDate,
  pricingPlan,
  priceDaily,
  priceWeekly,
  priceMonthly,
  requestedSqft,
  totalSqft
}) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Invalid start or end date');
  }

  const diffMs = end.getTime() - start.getTime();
  const durationDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;

  if (durationDays < 1) {
    throw new Error('End date must be on or after start date');
  }

  // Scale price proportionally by requested sq. ft relative to total listed sq. ft,
  // with a minimum floor of 25% of base listing rate to cover store overhead.
  const ratio = totalSqft > 0 ? Math.max(0.25, Math.min(1, requestedSqft / totalSqft)) : 1;

  let totalAmount = 0;
  if (pricingPlan === 'daily') {
    totalAmount = durationDays * priceDaily * ratio;
  } else if (pricingPlan === 'weekly') {
    const weeks = durationDays / 7;
    totalAmount = Math.max(1, weeks) * priceWeekly * ratio;
  } else if (pricingPlan === 'monthly') {
    const months = durationDays / 30;
    totalAmount = Math.max(1, months) * priceMonthly * ratio;
  } else {
    throw new Error('Invalid pricing plan');
  }

  return {
    durationDays,
    utilizationSharePct: Math.round(ratio * 100),
    totalAmount: Math.round(totalAmount)
  };
}
