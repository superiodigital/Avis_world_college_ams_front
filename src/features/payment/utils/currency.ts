export function currencySymbol(currency: string): string { return currency === "INR" ? "₹" : currency; }
export function formatPaymentMoney(amount: number, currency: string): string {
 return (currencySymbol(currency) + " " + new Intl.NumberFormat("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0)).trim();
}
