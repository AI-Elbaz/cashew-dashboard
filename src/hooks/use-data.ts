import {useEffect, useMemo, useState} from "react";

import Papa from "papaparse";
import {z} from "zod";

import {calculateExpenseTiers, COLORS, EXCHANGE_RATES} from "@/lib/utils";

import type {
  CategoryBreakdown,
  FilteredData,
  RawProcessedData,
  Timeframe,
  Transaction,
} from "@/types";

const STORAGE_KEY = "cashew_csv_cache";

const rawTransactionSchema = z.object({
  date: z.union([z.string(), z.date()]),
  amount: z.number(),
  account: z.string().optional().nullable(),
  currency: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
  income: z.union([z.boolean(), z.string(), z.number()]).optional().nullable(),
  type: z.string().optional().nullable(),
  "category name": z.string().optional().nullable(),
  "subcategory name": z.string().optional().nullable(),
  color: z.union([z.number(), z.string()]).optional().nullable(),
  icon: z.string().optional().nullable(),
  emoji: z.union([z.number(), z.string()]).optional().nullable(),
  budget: z.union([z.number(), z.string()]).optional().nullable(),
  objective: z.union([z.number(), z.string()]).optional().nullable(),
});

type RawTransaction = z.infer<typeof rawTransactionSchema>;

interface MonthlyData {
  rawIncome: number;
  expenses: number;
  netBalanceCorrection: number;
  categories: Record<string, number>;
}

const parseIncome = (
  value: boolean | string | number | undefined | null,
): boolean => {
  if (value === undefined) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value === "true";
  return value === 1;
};

const transformTransaction = (row: RawTransaction): Transaction => {
  const currency = row.currency?.toUpperCase().trim() || "EGP";
  const amount = row.amount;
  const rate = EXCHANGE_RATES[currency] || 1;

  return {
    account: row.account?.trim() || "",
    amount,
    currency,
    title: row.title?.trim() || "",
    note: row.note?.trim() || "",
    date: row.date instanceof Date ? row.date : new Date(row.date),
    income: parseIncome(row.income),
    type: row.type?.trim() || "",
    categoryName: row["category name"]?.trim() || "Uncategorized",
    subcategoryName: row["subcategory name"]?.trim() || "",
    color: typeof row.color === "number" ? row.color : null,
    icon: row.icon?.trim() || "",
    emoji: typeof row.emoji === "number" ? row.emoji : null,
    budget: typeof row.budget === "number" ? row.budget : null,
    objective: typeof row.objective === "number" ? row.objective : null,
    amountEGP: amount * rate,
  };
};

const calculateP99Threshold = (transactions: Transaction[]): number => {
  const expenses = transactions
    .filter(t => !t.income && Math.abs(t.amountEGP) > 0)
    .map(t => Math.abs(t.amountEGP))
    .sort((a, b) => a - b);

  if (expenses.length === 0) return 5000;

  const p99Index = Math.floor(expenses.length * 0.99);
  return Math.round(expenses[Math.min(p99Index, expenses.length - 1)]);
};

export const useFinancialData = () => {
  const [data, setData] = useState<RawProcessedData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<
    Timeframe | "thisMonth" | "lastYear"
  >("thisMonth");
  const [excludeBigExpenses, setExcludeBigExpenses] = useState<boolean>(false);
  const [bigExpenseThreshold, setBigExpenseThreshold] = useState<number>(0);

  const processData = (rawData: unknown[]) => {
    try {
      const validTransactions = rawData
        .map(row => {
          const parsed = rawTransactionSchema.safeParse(row);
          return parsed.success ? parsed.data : null;
        })
        .filter(
          (row): row is RawTransaction => row !== null && row.amount !== 0,
        );

      if (validTransactions.length === 0) {
        throw new Error("No valid transactions found in the CSV file.");
      }

      const transactions = validTransactions
        .map(transformTransaction)
        .sort((a, b) => a.date.getTime() - b.date.getTime());

      const balanceCorrections = transactions.filter(
        t => t.categoryName.toLowerCase() === "balance correction",
      );
      const operationalTransactions = transactions.filter(
        t => t.categoryName.toLowerCase() !== "balance correction",
      );

      const suggestedThreshold = calculateP99Threshold(operationalTransactions);

      setData({
        allTransactions: operationalTransactions,
        balanceCorrections,
        suggestedThreshold,
      });
      setBigExpenseThreshold(suggestedThreshold);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error processing data");
      setLoading(false);
    }
  };

  const parseCSVString = (csvString: string) => {
    Papa.parse(csvString, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: results => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setError("Failed to parse CSV data.");
          setLoading(false);
          return;
        }
        processData(results.data);
      },
      error: (err: Error) => {
        setError(err.message);
        setLoading(false);
      },
    });
  };

  useEffect(() => {
    const cachedData = localStorage.getItem(STORAGE_KEY);
    if (cachedData) {
      parseCSVString(cachedData);
    } else {
      setLoading(false);
    }
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = e => {
      const csvText = e.target?.result as string;
      if (!csvText) {
        setError("Failed to read file.");
        setLoading(false);
        return;
      }

      try {
        localStorage.setItem(STORAGE_KEY, csvText);
      } catch {
        console.warn("File too large to cache. Session only.");
      }

      parseCSVString(csvText);
    };

    reader.onerror = () => {
      setError("Error reading file");
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const clearData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setData(null);
    setLoading(false);
    setTimeframe("thisMonth");
  };

  const activeTransactionsList = useMemo(() => {
    if (!data) return [];

    let active = [...data.allTransactions];
    if (excludeBigExpenses) {
      const threshold = bigExpenseThreshold || 0;
      active = active.filter(
        t => t.income || Math.abs(t.amountEGP) <= threshold,
      );
    }

    return active.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [data, excludeBigExpenses, bigExpenseThreshold]);

  const currentBigExpenses = useMemo(() => {
    if (!data) return [];

    const threshold = bigExpenseThreshold || 0;
    return data.allTransactions
      .filter(t => !t.income && Math.abs(t.amountEGP) > threshold)
      .sort((a, b) => Math.abs(b.amountEGP) - Math.abs(a.amountEGP));
  }, [data, bigExpenseThreshold]);

  const monthlyDataResult = useMemo(() => {
    if (!data) return [];

    const monthlyData: Record<string, MonthlyData> = {};

    const getMonthKey = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    const initMonth = (key: string) => {
      if (!monthlyData[key]) {
        monthlyData[key] = {
          rawIncome: 0,
          expenses: 0,
          netBalanceCorrection: 0,
          categories: {},
        };
      }
    };

    data.balanceCorrections.forEach(t => {
      const key = getMonthKey(t.date);
      initMonth(key);

      if (t.income) {
        monthlyData[key].netBalanceCorrection += t.amountEGP;
      } else {
        monthlyData[key].netBalanceCorrection -= Math.abs(t.amountEGP);
      }
    });

    activeTransactionsList.forEach(t => {
      const key = getMonthKey(t.date);
      initMonth(key);

      if (t.income) {
        monthlyData[key].rawIncome += t.amountEGP;
      } else {
        const expenseAmount = Math.abs(t.amountEGP);
        monthlyData[key].expenses += expenseAmount;
        monthlyData[key].categories[t.categoryName] =
          (monthlyData[key].categories[t.categoryName] || 0) + expenseAmount;
      }
    });

    return Object.entries(monthlyData)
      .map(([month, d]) => {
        const adjustedIncome = d.rawIncome + d.netBalanceCorrection;
        const savings = adjustedIncome - d.expenses;

        return {
          month,
          income: adjustedIncome,
          expenses: d.expenses,
          savings,
          savingsRate: adjustedIncome > 0 ? savings / adjustedIncome : 0,
          categories: d.categories,
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [data, activeTransactionsList]);

  const filteredData = useMemo((): FilteredData | null => {
    if (!data || monthlyDataResult.length === 0) return null;

    const now = new Date();
    let startDate = new Date(0);
    const endDate = new Date();

    if (timeframe !== "all") {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);

      switch (timeframe) {
        case "thisMonth":
          startDate.setDate(1);
          break;
        case "3months":
          startDate.setMonth(now.getMonth() - 2);
          startDate.setDate(1);
          break;
        case "6months":
          startDate.setMonth(now.getMonth() - 5);
          startDate.setDate(1);
          break;
        case "year":
          startDate.setMonth(0);
          startDate.setDate(1);
          break;
        case "lastYear":
          startDate.setFullYear(now.getFullYear() - 1, 0, 1);
          endDate.setFullYear(now.getFullYear() - 1, 11, 31);
          endDate.setHours(23, 59, 59, 999);
          break;
      }
    }

    const filteredMonthly = monthlyDataResult.filter(m => {
      const [year, month] = m.month.split("-").map(Number);
      const monthStart = new Date(year, month - 1, 1);
      const monthEnd = new Date(year, month, 0);
      return monthStart <= endDate && monthEnd >= startDate;
    });

    const filteredTransactions = activeTransactionsList.filter(
      t => t.date >= startDate && t.date <= endDate,
    );

    const totalIncome = filteredMonthly.reduce((sum, m) => sum + m.income, 0);
    const totalExpenses = filteredMonthly.reduce(
      (sum, m) => sum + m.expenses,
      0,
    );
    const totalSavings = filteredMonthly.reduce((sum, m) => sum + m.savings, 0);
    const months = filteredMonthly.length;

    const avgIncome = months > 0 ? totalIncome / months : 0;
    const avgExpenses = months > 0 ? totalExpenses / months : 0;
    const avgSavings = months > 0 ? totalSavings / months : 0;

    const incomes = filteredMonthly.map(m => m.income);
    const incomeStdDev = Math.sqrt(
      incomes.reduce((sum, i) => sum + Math.pow(i - avgIncome, 2), 0) /
        incomes.length,
    );
    const incomeVolatility =
      avgIncome > 0 ? (incomeStdDev / avgIncome) * 100 : 0;

    const categoryTotals: Record<string, number> = {};
    filteredMonthly.forEach(month => {
      Object.entries(month.categories).forEach(([cat, amount]) => {
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
      });
    });

    const categoryBreakdown: CategoryBreakdown[] = Object.entries(
      categoryTotals,
    )
      .map(([name, value]) => ({
        name,
        value,
        monthly: value / months,
        percent: totalExpenses > 0 ? value / totalExpenses : 0,
        fill: "#8884d8",
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
      .map((cat, idx) => ({...cat, fill: COLORS[idx % COLORS.length]}));

    return {
      monthlySummary: filteredMonthly,
      categoryBreakdown,
      percentileTiers: calculateExpenseTiers(filteredTransactions),
      stats: {
        avgIncome,
        avgExpenses,
        avgSavings,
        avgSavingsRate: avgIncome > 0 ? avgSavings / avgIncome : 0,
        totalIncome,
        totalExpenses,
        months,
        incomeVolatility,
        emergencyFund3m: avgExpenses * 3,
        emergencyFund6m: avgExpenses * 6,
        currentSavingsEGP: totalIncome - totalExpenses,
        monthsCovered:
          avgExpenses > 0 ? (totalIncome - totalExpenses) / avgExpenses : 0,
      },
    };
  }, [monthlyDataResult, activeTransactionsList, timeframe, data]);

  return {
    filteredData,
    loading,
    error,
    handleFileUpload,
    clearData,
    controls: {
      timeframe,
      setTimeframe,
      excludeBigExpenses,
      setExcludeBigExpenses,
      bigExpenseThreshold,
      setBigExpenseThreshold,
      currentBigExpenses,
    },
  };
};
