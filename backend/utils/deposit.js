export function depositPercent(settings) {
    const percent = Number(process.env.PARTIAL_PAYMENT_PERCENT || 30);
    return settings?.allow_partial_payments !== false && percent > 0 && percent < 100
        ? percent : 0;
}
