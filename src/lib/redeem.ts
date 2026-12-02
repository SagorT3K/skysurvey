export const REDEEM_METHODS = [
  {
    id: "giftcard_amazon",
    label: "Amazon",
    group: "giftcard",
    logo: "/brands/amazon.svg",
    accent: "border-amber-200 bg-amber-50/60",
    tagline: "Amazon.com e-gift code",
  },
  {
    id: "giftcard_visa",
    label: "Visa",
    group: "giftcard",
    logo: "/brands/visa.svg",
    accent: "border-sky-200 bg-sky-50/60",
    tagline: "Virtual prepaid card",
  },
  {
    id: "giftcard_starbucks",
    label: "Starbucks",
    group: "giftcard",
    logo: "/brands/starbucks.svg",
    accent: "border-emerald-200 bg-emerald-50/60",
    tagline: "Digital Starbucks card",
  },
  {
    id: "giftcard_netflix",
    label: "Netflix",
    group: "giftcard",
    logo: "/brands/netflix.svg",
    accent: "border-rose-200 bg-rose-50/60",
    tagline: "Streaming gift code",
  },
  {
    id: "giftcard_uber",
    label: "Uber",
    group: "giftcard",
    logo: "/brands/uber.svg",
    accent: "border-slate-300 bg-slate-100/70",
    tagline: "Rides & Uber Eats",
  },
] as const;

export type RedeemMethodId = (typeof REDEEM_METHODS)[number]["id"];

export const REDEEM_METHOD_IDS: Set<string> = new Set(REDEEM_METHODS.map((m) => m.id));

export const REDEEM_AMOUNT_CENTS = [500, 1000, 1500] as const;

export function methodLabel(method: string): string {
  if (method === "paypal") return "PayPal";
  if (method === "crypto_btc") return "Crypto · Bitcoin";
  if (method === "crypto_usdt") return "Crypto · USDT";
  const m = REDEEM_METHODS.find((x) => x.id === method);
  if (!m) return method;
  return `Gift card · ${m.label}`;
}
