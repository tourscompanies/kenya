import "server-only";

/**
 * The Paystack secret key from the hosting environment. Tolerates copy-paste slips (spaces, quotes, a new line)
 * and a few common variable names, so a key pasted into the host is found.
 */
const NAMES = ["PAYSTACK_SECRET_KEY", "PAYSTACK_SECRET", "PAYSTACK_SK", "PAYSTACK_KEY", "NEXT_PUBLIC_PAYSTACK_SECRET_KEY"];
export function paystackKey(): string {
  for (const n of NAMES) {
    const v = (process.env[n] ?? "").trim().replace(/^["']|["']$/g, "").trim();
    if (v.startsWith("sk_")) return v;
  }
  return "";
}
export const paystackReady = () => /^sk_(live|test)_[A-Za-z0-9]+$/.test(paystackKey());

/** What the host has, without revealing the key: which name holds something, and whether it looks like a secret key. */
export function paystackKeyStatus() {
  const found = NAMES.filter((n) => (process.env[n] ?? "").trim() !== "");
  const key = paystackKey();
  const any = found.length ? (process.env[found[0]] ?? "").trim() : "";
  return {
    ready: paystackReady(),
    mode: key.startsWith("sk_live_") ? "live" : key.startsWith("sk_test_") ? "test" : null,
    variables_found: found,
    problem: paystackReady() ? null
      : !found.length ? "No Paystack key on the server. Add PAYSTACK_SECRET_KEY in the hosting settings, then redeploy or restart."
      : any.startsWith("pk_") ? "This is the PUBLIC key (pk_…). Use the SECRET key (sk_…) from Paystack Settings → API Keys."
      : "The value does not look like a Paystack secret key (it should start with sk_live_ or sk_test_).",
  };
}
