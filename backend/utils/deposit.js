export function isValidDeposit(amount) {
    return Number.isInteger(amount) && amount > 0 && Number.isSafeInteger(amount * 100);
}

// Existing venues need to set a rupee amount before offering an advance.
export function depositAmount(settings) {
    const amount = settings?.partial_payment_amount;
    return settings?.allow_partial_payments && isValidDeposit(amount) ? amount : 0;
}
