import {useState} from "react";

import {
  AlertCircle,
  Bot,
  Calendar,
  Check,
  CreditCard,
  DollarSign,
  FileSpreadsheet,
  Filter,
  Layers,
  PiggyBank,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";

import {Alert, AlertDescription, AlertTitle} from "@/components/ui/alert";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Skeleton} from "@/components/ui/skeleton";
import {Switch} from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {Tabs, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {
  cn,
  formatAxisCompact,
  formatEGP,
  formatOriginalCurrency,
  formatUSD,
  getRecommendation,
} from "@/lib/utils";
import {useFinancialData} from "./hooks/use-data";

import type {PercentileTier, Timeframe} from "./types";

const trendChartConfig = {
  income: {label: "Income", color: "#10b981"},
  expenses: {label: "Expenses", color: "#ef4444"},
  savings: {label: "Savings", color: "#3b82f6"},
};

const tiersChartConfig = {
  amount: {label: "Amount", color: "#64748b"},
};

const savingsRateConfig = {
  savingsRate: {label: "Savings Rate", color: "#8b5cf6"},
};

export default function App() {
  const {filteredData, loading, error, handleFileUpload, clearData, controls} =
    useFinancialData();
  const [isCopied, setIsCopied] = useState(false);

  // UPDATED: Date Logic with Last Year support
  const getDateRangeLabel = (tf: Timeframe | "thisMonth" | "lastYear") => {
    if (tf === "all") return "All available history";

    const now = new Date();
    const start = new Date();
    const end = new Date(); // Defaults to now

    // Reset to start of day
    start.setHours(0, 0, 0, 0);

    if (tf === "thisMonth") {
      start.setDate(1);
    } else if (tf === "3months") {
      start.setMonth(now.getMonth() - 2);
      start.setDate(1);
    } else if (tf === "6months") {
      start.setMonth(now.getMonth() - 5);
      start.setDate(1);
    } else if (tf === "year") {
      start.setMonth(0);
      start.setDate(1);
    } else if (tf === "lastYear") {
      // Explicit range for display
      start.setFullYear(now.getFullYear() - 1, 0, 1);
      end.setFullYear(now.getFullYear() - 1, 11, 31);
      return `${start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })} - ${end.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    }

    return `Since ${start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;
  };

  const handleCopyContext = async () => {
    if (!filteredData) return;

    const {stats, monthlySummary, categoryBreakdown, percentileTiers} =
      filteredData;
    const {
      timeframe,
      bigExpenseThreshold,
      excludeBigExpenses,
      currentBigExpenses,
    } = controls;

    let md = `# Financial Dashboard Export\n`;
    md += `**Date:** ${new Date().toLocaleDateString()}\n`;
    md += `**Timeframe:** ${timeframe} (${getDateRangeLabel(timeframe)})\n`;
    md += `**Big Expense Filter:** ${
      excludeBigExpenses ? "Excluded" : "Included"
    } (> ${bigExpenseThreshold})\n\n`;

    md += `## 1. Key Statistics (Averages & Totals)\n`;
    md += `- **Avg Monthly Income:** ${formatEGP.format(stats.avgIncome)}\n`;
    md += `- **Avg Monthly Expenses:** ${formatEGP.format(
      stats.avgExpenses,
    )}\n`;
    md += `- **Avg Savings Rate:** ${(stats.avgSavingsRate * 100).toFixed(
      1,
    )}%\n`;
    md += `- **Runway:** ${stats.monthsCovered.toFixed(
      1,
    )} months (Target: 6m = ${formatEGP.format(stats.emergencyFund6m)})\n`;
    md += `- **Total Saved (Period):** ${formatEGP.format(
      stats.totalIncome - stats.totalExpenses,
    )}\n`;
    md += `- **Income Volatility:** ${Math.round(stats.incomeVolatility)}%\n\n`;

    md += `## 2. Monthly Breakdown\n`;
    md += `| Month | Income | Expenses | Savings | Rate |\n`;
    md += `|---|---|---|---|---|\n`;
    monthlySummary.forEach(m => {
      md += `| ${m.month} | ${Math.round(m.income)} | ${Math.round(
        m.expenses,
      )} | ${Math.round(m.savings)} | ${(m.savingsRate * 100).toFixed(0)}% |\n`;
    });
    md += `\n`;

    md += `## 3. Top Spending Categories (Monthly Avg)\n`;
    categoryBreakdown.slice(0, 10).forEach(cat => {
      md += `- **${cat.name}:** ${formatEGP.format(cat.monthly)}/mo (${(
        cat.percent * 100
      ).toFixed(1)}% of expenses)\n`;
    });
    md += `\n`;

    md += `## 4. Expense Tiers (Purchasing Power)\n`;
    percentileTiers.forEach(tier => {
      md += `- **${tier.label}:** ${formatEGP.format(tier.amount)} (${
        tier.description
      })\n`;
    });
    md += `\n`;

    if (currentBigExpenses.length > 0) {
      md += `## 5. Largest Transactions (${
        excludeBigExpenses ? "Excluded from charts" : "Included"
      })\n`;
      currentBigExpenses.slice(0, 10).forEach(t => {
        md += `- ${t.date.toISOString().split("T")[0]}: **${formatEGP.format(
          Math.abs(t.amountEGP),
        )}** - ${t.categoryName} (${t.title || t.note || "No desc"})\n`;
      });
    }

    try {
      await navigator.clipboard.writeText(md);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  if (loading)
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-4 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );

  // --- NEW: Upload Screen ---
  if (!filteredData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 p-4">
        <Card className="w-full max-w-md shadow-lg border-2 border-slate-200 border-dashed">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-8 h-8 text-blue-600" />
            </div>
            <CardTitle className="text-xl">Import Data</CardTitle>
            <CardDescription>
              Upload your Cashew CSV export to generate your financial
              dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4 text-left">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="dropzone-file"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-blue-100 border-dashed rounded-lg cursor-pointer bg-blue-50/50 hover:bg-blue-100/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-blue-400 mb-2" />
                  <p className="text-sm text-slate-500 font-medium">
                    Click to upload CSV
                  </p>
                </div>
                <Input
                  id="dropzone-file"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const recommendation = getRecommendation(filteredData.stats);
  const {
    timeframe,
    setTimeframe,
    excludeBigExpenses,
    setExcludeBigExpenses,
    bigExpenseThreshold,
    setBigExpenseThreshold,
    currentBigExpenses,
  } = controls;

  return (
    <div className="p-4 md:p-8 space-y-8 bg-slate-50/50 min-h-screen">
      {/* --- HEADER --- */}
      <div className="flex flex-col space-y-6">
        {/* Top Row: Title & Primary Actions */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Financial Dashboard
            </h1>
            <p className="text-slate-500 mt-1">
              Overview of your income, expenses, and savings health.
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={clearData} className="bg-white">
              <Upload className="w-4 h-4 mr-2" />
              New Upload
            </Button>
            <Button
              variant="outline"
              onClick={handleCopyContext}
              className={cn(
                "transition-all",
                isCopied
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white",
              )}>
              {isCopied ? (
                <Check className="w-4 h-4 mr-2" />
              ) : (
                <Bot className="w-4 h-4 mr-2" />
              )}
              {isCopied ? "Copied" : "AI Context"}
            </Button>
          </div>
        </div>

        {/* Toolbar Row: Tabs & Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-1 rounded-xl border shadow-sm">
          {/* Left: Timeframe Tabs */}
          <div className="p-1">
            <Tabs
              defaultValue="thisMonth"
              value={timeframe}
              onValueChange={v => setTimeframe(v as Timeframe | "thisMonth")}
              className="w-full md:w-auto">
              <TabsList className="grid w-full md:w-auto grid-cols-6 h-9">
                <TabsTrigger value="thisMonth">Month</TabsTrigger>
                <TabsTrigger value="3months">3M</TabsTrigger>
                <TabsTrigger value="6months">6M</TabsTrigger>
                <TabsTrigger value="year">YTD</TabsTrigger>
                <TabsTrigger value="lastYear">Last Year</TabsTrigger>
                <TabsTrigger value="all">Max</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="hidden xl:block h-6 w-px bg-slate-200 mx-2" />

          {/* Right: Filters & Info */}
          <div className="flex flex-col md:flex-row items-center gap-4 px-3 pb-2 xl:pb-0">
            {/* Date Label */}
            <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-50 px-3 py-1.5 rounded-md border border-slate-100 min-w-50 justify-center">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{getDateRangeLabel(timeframe)}</span>
            </div>

            {/* Big Expense Controls */}
            <div className="flex items-center gap-3 pl-2 md:border-l md:border-slate-100">
              <div className="flex items-center gap-2">
                <Switch
                  id="big-expenses"
                  checked={excludeBigExpenses}
                  onCheckedChange={setExcludeBigExpenses}
                />
                <Label
                  htmlFor="big-expenses"
                  className="text-sm font-medium text-slate-700 cursor-pointer">
                  Exclude Big Expenses
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-medium">
                  {">"}
                </span>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">
                    EGP
                  </span>
                  <Input
                    type="number"
                    className="h-8 w-24 pl-9 pr-2 text-xs bg-slate-50 border-slate-200 focus-visible:ring-1"
                    value={bigExpenseThreshold}
                    onChange={e =>
                      setBigExpenseThreshold(Number(e.target.value))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* --- END HEADER --- */}

      <Alert
        variant={
          recommendation.type === "destructive" ? "destructive" : "default"
        }
        className={cn(
          "transition-colors",
          recommendation.type === "success" &&
            "border-green-200 bg-green-50 text-green-900",
          recommendation.type === "warning" &&
            "border-yellow-200 bg-yellow-50 text-yellow-900",
        )}>
        <AlertCircle
          className={cn(
            "h-4 w-4",
            recommendation.type === "success" && "text-green-600",
            recommendation.type === "warning" && "text-yellow-600",
          )}
        />
        <AlertTitle className="ml-2 font-semibold">
          {recommendation.title}
        </AlertTitle>
        <AlertDescription className="ml-2">
          {recommendation.message}
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI Cards */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Monthly Income
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {formatEGP.format(filteredData.stats.avgIncome)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              ~{formatUSD.format(filteredData.stats.avgIncome / 47.55)} USD
            </p>
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
              <span className="text-slate-600 font-medium">Volatility</span>
              <span
                className={cn(
                  "font-bold",
                  filteredData.stats.incomeVolatility > 50
                    ? "text-amber-600"
                    : "text-slate-900",
                )}>
                {Math.round(filteredData.stats.incomeVolatility)}%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Monthly Expenses
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {formatEGP.format(filteredData.stats.avgExpenses)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              ~{formatUSD.format(filteredData.stats.avgExpenses / 47.55)} USD
            </p>
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
              <span className="text-slate-600 font-medium">Daily Average</span>
              <span className="font-bold text-slate-900">
                {formatEGP.format(filteredData.stats.avgExpenses / 30)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Monthly Savings
            </CardTitle>
            <DollarSign className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {formatEGP.format(filteredData.stats.avgSavings)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              ~{formatUSD.format(filteredData.stats.avgSavings / 47.55)} USD
            </p>
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
              <span className="text-slate-600 font-medium">Savings Rate</span>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs border-0",
                  filteredData.stats.avgSavingsRate >= 0.4
                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                    : filteredData.stats.avgSavingsRate >= 0.2
                      ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                      : "bg-rose-100 text-rose-800 hover:bg-rose-100",
                )}>
                {Math.round(filteredData.stats.avgSavingsRate * 100)}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Financial Runway
            </CardTitle>
            <ShieldCheck className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {filteredData.stats.monthsCovered.toFixed(1)}{" "}
              <span className="text-lg font-normal text-muted-foreground">
                Months
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Secured with your current savings.
            </p>
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
              <span className="text-slate-600 font-medium">6-Month Target</span>
              <span className="font-bold text-slate-900">
                {formatEGP.format(filteredData.stats.emergencyFund6m)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Income
                </p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">
                  {formatEGP.format(filteredData.stats.totalIncome)}
                </h3>
              </div>
              <div className="p-2 bg-emerald-100 rounded-full">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Over {filteredData.stats.months} months
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Expenses
                </p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">
                  {formatEGP.format(filteredData.stats.totalExpenses)}
                </h3>
              </div>
              <div className="p-2 bg-rose-100 rounded-full">
                <CreditCard className="w-5 h-5 text-rose-600" />
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Over {filteredData.stats.months} months
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-slate-500">Net Saved</p>
                <h3 className="text-2xl font-bold text-blue-600 mt-1">
                  {formatEGP.format(
                    filteredData.stats.totalIncome -
                      filteredData.stats.totalExpenses,
                  )}
                </h3>
              </div>
              <div className="p-2 bg-blue-100 rounded-full">
                <PiggyBank className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Retained earnings this period
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Financial Trends</CardTitle>
            <CardDescription>
              Income vs Expenses vs Savings over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={trendChartConfig} className="h-70 w-full">
              <LineChart
                data={filteredData.monthlySummary}
                margin={{top: 5, right: 10, left: 0, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{fontSize: 12, fill: "#64748b"}}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  tick={{fontSize: 12, fill: "#64748b"}}
                  tickFormatter={value => formatAxisCompact.format(value)}
                  axisLine={false}
                  tickLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="income"
                  stroke="var(--color-income)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{r: 6}}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  stroke="var(--color-expenses)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{r: 6}}
                />
                <Line
                  type="monotone"
                  dataKey="savings"
                  stroke="var(--color-savings)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{r: 6}}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Savings Rate</CardTitle>
            <CardDescription>Percentage of income saved</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={savingsRateConfig} className="h-70 w-full">
              <BarChart data={filteredData.monthlySummary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{fontSize: 10, fill: "#64748b"}}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{fontSize: 12, fill: "#64748b"}}
                  tickFormatter={value => `${(value * 100).toFixed(0)}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="savingsRate" radius={[4, 4, 0, 0]}>
                  {filteredData.monthlySummary.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.savingsRate >= 0.4
                          ? "#10b981"
                          : entry.savingsRate >= 0.2
                            ? "#f59e0b"
                            : "#ef4444"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
            <div className="flex justify-center gap-3 text-xs mt-2 text-slate-500">
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1" />{" "}
                Good (40%+)
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-amber-500 mr-1" /> Fair
                (20-40%)
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-red-500 mr-1" /> Low
                (&lt;20%)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-slate-500" />
              Expense Tiers
            </CardTitle>
            <CardDescription>
              At what amount does a purchase become "High" for you?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={tiersChartConfig} className="h-70 w-full">
              <BarChart
                data={filteredData.percentileTiers}
                layout="vertical"
                margin={{top: 5, right: 30, left: 20, bottom: 5}}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{fontSize: 12, fill: "#64748b"}}
                  width={80}
                  axisLine={false}
                  tickLine={false}
                />
                <ChartTooltip
                  cursor={false}
                  content={({active, payload}) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload as PercentileTier;
                    return (
                      <div className="rounded-lg border bg-background p-3 shadow-md">
                        <div className="text-sm font-semibold mb-1">
                          {data.label}
                        </div>
                        <div className="text-xl font-bold text-slate-900 mb-1">
                          {formatEGP.format(data.amount)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {data.countLabel}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 italic">
                          {data.description}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="amount"
                  barSize={30}
                  radius={[0, 4, 4, 0]}
                  label={{
                    position: "right",
                    formatter: (v: number) => formatAxisCompact.format(v),
                    fill: "#64748b",
                    fontSize: 12,
                  }}>
                  {filteredData.percentileTiers.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Top Categories</CardTitle>
            <CardDescription>
              Highest spending areas by monthly average
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredData.categoryBreakdown.slice(0, 6).map((cat, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-1.5 h-8 rounded-full"
                      style={{backgroundColor: cat.fill}}
                    />
                    <div>
                      <p className="font-medium text-sm">{cat.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(cat.percent * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">
                      {formatEGP.format(cat.monthly)}/mo
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {currentBigExpenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-amber-500" />
              Big Expenses ({">"} {formatEGP.format(bigExpenseThreshold)})
            </CardTitle>
            <CardDescription>
              {excludeBigExpenses
                ? `These ${currentBigExpenses.length} transactions are currently EXCLUDED from the charts above.`
                : `These ${currentBigExpenses.length} transactions are currently INCLUDED in the charts above.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentBigExpenses.slice(0, 10).map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium text-slate-600">
                      {item.date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.categoryName}</Badge>
                      {item.subcategoryName && (
                        <span className="text-xs text-muted-foreground ml-2">
                          {item.subcategoryName}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-600 max-w-50 truncate">
                      {item.title || item.note || "-"}
                    </TableCell>
                    <TableCell className="text-right font-bold text-rose-600">
                      {formatEGP.format(Math.abs(item.amountEGP))}
                      {item.currency !== "EGP" && (
                        <div className="text-xs font-normal text-slate-400">
                          {formatOriginalCurrency(
                            Math.abs(item.amount),
                            item.currency,
                          )}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {currentBigExpenses.length > 10 && (
              <div className="text-center py-4 text-sm text-muted-foreground border-t mt-2">
                Showing top 10 of {currentBigExpenses.length} big expenses
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
