export type Timeframe = "3months" | "6months" | "year" | "all";

export interface Transaction {
  account: string;
  amount: number;
  currency: string;
  title: string;
  note: string;
  date: Date;
  income: boolean;
  type: string;
  categoryName: string;
  subcategoryName: string;
  color: number | null;
  icon: string;
  emoji: number | null;
  budget: number | null;
  objective: number | null;
  amountEGP: number;
}

export interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
  categories: Record<string, number>;
}

export interface CategoryBreakdown {
  name: string;
  value: number;
  monthly: number;
  percent: number;
  fill: string;
}

export interface PercentileTier {
  label: string;
  amount: number;
  description: string;
  fill: string;
  countLabel: string;
}

export interface Stats {
  avgIncome: number;
  avgExpenses: number;
  avgSavings: number;
  avgSavingsRate: number;
  totalIncome: number;
  totalExpenses: number;
  months: number;
  incomeVolatility: number;
  emergencyFund3m: number;
  emergencyFund6m: number;
  currentSavingsEGP: number;
  monthsCovered: number;
}

export interface FilteredData {
  monthlySummary: MonthlyData[];
  categoryBreakdown: CategoryBreakdown[];
  percentileTiers: PercentileTier[];
  stats: Stats;
}

export interface RawProcessedData {
  allTransactions: Transaction[];
  balanceCorrections: Transaction[];
  suggestedThreshold: number;
}

export interface Recommendation {
  type: "default" | "destructive" | "warning" | "success";
  title: string;
  message: string;
}
