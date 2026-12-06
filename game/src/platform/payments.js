/**
 * Google Pay / UPI & Gateway Checkout Configuration for Aegis Pulse: Grid Defense.
 * Automatically hidden inside strict ad portals (CrazyGames / Poki) via PlatformSDKAdapter.
 *
 * Configure either:
 * 1) razorpayOrCashfreeUrl: Hosted Google Pay + UPI checkout link (recommended for India commercial sales, ₹0 setup).
 * 2) upiVpa: Verified Merchant UPI ID (e.g., "yourname@okaxis") for direct upi://pay mobile intents.
 */

export const PAYMENT_CONFIG = {
  payeeName: "Aegis Pulse Studio",
  upiVpa: "", // Set your Merchant UPI ID here, e.g. "studio@okicici"
  merchantCode: "5734", // MCC 5734: Computer Software Stores
  suggestedAmountInr: 99,
  razorpayOrCashfreeUrl: "", // Optional hosted Razorpay/Cashfree Google Pay Payment Page URL
  itchUrl: "https://itch.io/", // Update with your published itch.io game URL
};

export function buildUpiDeepLink({
  vpa = PAYMENT_CONFIG.upiVpa,
  payeeName = PAYMENT_CONFIG.payeeName,
  amountInr = PAYMENT_CONFIG.suggestedAmountInr,
  merchantCode = PAYMENT_CONFIG.merchantCode,
  note = "Aegis Pulse Commander Support",
} = {}) {
  const cleanVpa = String(vpa || "").trim();
  if (!cleanVpa || !cleanVpa.includes("@")) return null;
  const txnRef = `AP${Date.now().toString(36).toUpperCase()}`;
  const params = new URLSearchParams({
    pa: cleanVpa,
    pn: payeeName,
    mc: merchantCode,
    tr: txnRef,
    tn: note,
    am: Number(amountInr).toFixed(2),
    cu: "INR",
  });
  return `upi://pay?${params.toString()}`;
}
