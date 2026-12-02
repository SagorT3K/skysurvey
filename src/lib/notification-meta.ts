import { Bell, Coins, Gift, TrendingDown, TrendingUp, Trophy, UserPlus, Wallet } from "lucide-react";

export const TYPE_META: Record<string, { icon: typeof Bell; cls: string }> = {
  survey: { icon: Coins, cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  screenout: { icon: TrendingDown, cls: "bg-red-50 text-red-700 ring-1 ring-red-200" },
  coins: { icon: TrendingUp, cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  referral: { icon: UserPlus, cls: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" },
  payout: { icon: Wallet, cls: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" },
  voucher: { icon: Gift, cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" },
  crypto: { icon: Coins, cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
  level: { icon: Trophy, cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
  hold: { icon: TrendingDown, cls: "bg-red-50 text-red-700 ring-1 ring-red-200" },
  system: { icon: Bell, cls: "bg-slate-100 text-slate-600 ring-1 ring-slate-200" },
};
