import {type ClassValue, clsx} from "clsx";
import {twMerge} from "tailwind-merge";

import type {PercentileTier, Recommendation, Stats, Transaction} from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const EXCHANGE_RATES: Record<string, number> = {
  EGP: 1,
  USD: 47.55,
  USDT: 47.55,
};

export const COLORS = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
];

export const formatEGP = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 0,
});

export const formatUSD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const formatAxisCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EGP",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatOriginalCurrency = (amount: number, currency: string) => {
  try {
    let c = currency;
    if (c === "USDT") c = "USD";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: c,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
};

export const calculateExpenseTiers = (
  transactions: Transaction[],
): PercentileTier[] => {
  const expenses = transactions
    .filter(t => !t.income && Math.abs(t.amountEGP) > 0)
    .map(t => Math.abs(t.amountEGP))
    .sort((a, b) => a - b);

  if (expenses.length === 0) return [];

  const total = expenses.length;
  const getVal = (p: number) => {
    const i = Math.floor((p / 100) * total);
    return expenses[Math.min(i, total - 1)];
  };

  return [
    {
      label: "Median (P50)",
      amount: getVal(50),
      description: "50% of purchases",
      fill: "#10b981",
      countLabel: `~${Math.floor(total * 0.5)} items below`,
    },
    {
      label: "High (P75)",
      amount: getVal(75),
      description: "75% of purchases",
      fill: "#f59e0b",
      countLabel: `~${Math.floor(total * 0.75)} items below`,
    },
    {
      label: "Top 10% (P90)",
      amount: getVal(90),
      description: "Top 10%",
      fill: "#f97316",
      countLabel: `~${Math.ceil(total * 0.1)} items above`,
    },
    {
      label: "Top 1% (P99)",
      amount: getVal(99),
      description: "Top 1%",
      fill: "#ef4444",
      countLabel: `~${Math.max(1, Math.ceil(total * 0.01))} items above`,
    },
  ];
};

export const getRecommendation = (stats: Stats): Recommendation => {
  if (stats.avgSavingsRate < 0.2) {
    return {
      type: "destructive",
      title: "Low Savings Rate",
      message:
        "You're saving less than 20% of income. Aim for 40-50% savings rate to build financial security.",
    };
  } else if (stats.incomeVolatility > 50) {
    return {
      type: "warning",
      title: "High Income Volatility",
      message:
        "Your income varies significantly. Focus on securing more consistent clients or retainer contracts.",
    };
  } else if (stats.monthsCovered < 6) {
    return {
      type: "warning",
      title: "Build Emergency Fund",
      message: `You need 6 months expenses saved. You're at ${stats.monthsCovered.toFixed(1)} months currently.`,
    };
  } else {
    return {
      type: "success",
      title: "Good Financial Position",
      message:
        "You're on track! Maintain savings rate and keep building your emergency fund.",
    };
  }
};
