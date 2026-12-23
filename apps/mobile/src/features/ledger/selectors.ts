import { DEFAULT_CATEGORIES } from "@starter/shared/categories";
import { addDays, dayOf, daysInMonth, monthOf } from "@/lib/dates";
import { formatNumber } from "@/lib/money";
import type {
  Budgets,
  BudgetPeriod,
  Category,
  CustomCategory,
  Transaction,
  TransactionType,
} from "./types";

// Every total in the app is computed here from the entries themselves, so the
// home screen, history, charts, and exports can never disagree.

// Close to a limit, or to spending everything that came in.
export const CAUTION_RATIO = 0.8;
export type Level = "normal" | "caution" | "over";

export function levelOf(spent: number, limit: number): Level {
  if (limit <= 0) return "normal";
  if (spent > limit) return "over";
  return spent >= limit * CAUTION_RATIO ? "caution" : "normal";
}

// Newest day first; within a day, the latest entry first.
export function newestFirst(transactions: Transaction[]) {
  return transactions
    .filter((item) => !item.deleted)
    .sort(
      (a, b) =>
        b.transactionDate.localeCompare(a.transactionDate) ||
        b.createdAt.localeCompare(a.createdAt),
    );
}

export function allCategories(custom: CustomCategory[]): Category[] {
  return [
    ...DEFAULT_CATEGORIES.map((item) => ({
      ...item,
      isArchived: false,
      isDefault: true,
    })),
    ...custom.map((item) => ({ ...item, isDefault: false })),
  ];
}

export function sumOf(transactions: Transaction[], type: TransactionType) {
  let total = 0;
  for (const item of transactions) if (item.type === type) total += item.amount;
  return total;
}

export type Share = Category & { value: number };

// Spending per category, largest first. Categories without spending are left out.
export function spendingByCategory(
  transactions: Transaction[],
  categories: Category[],
): Share[] {
  const totals = new Map<string, number>();
  for (const item of transactions)
    if (item.type === "expense")
      totals.set(
        item.categoryId,
        (totals.get(item.categoryId) ?? 0) + item.amount,
      );
  return categories
    .map((item) => ({ ...item, value: totals.get(item.id) ?? 0 }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function monthSummary(transactions: Transaction[], month: string) {
  const entries = transactions.filter(
    (item) => monthOf(item.transactionDate) === month,
  );
  const income = sumOf(entries, "income");
  const spent = sumOf(entries, "expense");
  return {
    entries,
    income,
    spent,
    remaining: income - spent,
    percent: income ? Math.round((spent / income) * 100) : 0,
    level: levelOf(spent, income),
  };
}

export function budgetUsage(
  budgets: Budgets,
  transactions: Transaction[],
  today: string,
) {
  const spentIn: Record<BudgetPeriod, number> = {
    daily: sumOf(
      transactions.filter((item) => item.transactionDate === today),
      "expense",
    ),
    monthly: monthSummary(transactions, monthOf(today)).spent,
  };
  return (["daily", "monthly"] as const).map((period) => {
    const { amount, isActive } = budgets[period];
    const spent = spentIn[period];
    return {
      period,
      amount,
      isActive,
      spent,
      ratio: amount ? spent / amount : 0,
      level: isActive ? levelOf(spent, amount) : ("normal" as Level),
    };
  });
}

const PERIOD_NAMES = { daily: "harian", monthly: "bulanan" } as const;

// The one short line next to the balance: overspending first, then the limit
// that is closest, then plain usage.
export function spendingNotice(
  summary: ReturnType<typeof monthSummary>,
  usage: ReturnType<typeof budgetUsage>,
): { level: Level; text: string } {
  const [limit] = usage
    .filter((item) => item.level !== "normal")
    .sort((a, b) => b.ratio - a.ratio);
  if (summary.level === "over")
    return { level: "over", text: `Boncos, ${summary.percent}%` };
  if (limit?.level === "over")
    return { level: "over", text: `Lewat batas ${PERIOD_NAMES[limit.period]}` };
  if (summary.level === "caution")
    return { level: "caution", text: `Hampir boncos, ${summary.percent}%` };
  if (limit)
    return {
      level: "caution",
      text: `Batas ${PERIOD_NAMES[limit.period]} ${Math.round(limit.ratio * 100)}%`,
    };
  return {
    level: "normal",
    text: summary.income
      ? `${summary.percent}% terpakai`
      : "Belum ada pemasukan",
  };
}

export type RangeFilter = "all" | "today" | "week" | "custom";
export type HistoryFilter = {
  query: string;
  type: TransactionType | "all";
  categoryIds: string[];
  range: RangeFilter;
  from: string;
  to: string;
};

export function rangeDates(
  range: RangeFilter,
  today: string,
  custom: { from: string; to: string },
): { from?: string; to?: string } {
  if (range === "today") return { from: today, to: today };
  if (range === "week") return { from: addDays(today, -6), to: today };
  if (range === "custom") return custom;
  return {};
}

// Matches the note, the category name, or the amount ("25000" and "25.000").
export function filterHistory(
  transactions: Transaction[],
  categories: Category[],
  filter: HistoryFilter,
  today: string,
) {
  const names = new Map(categories.map((item) => [item.id, item.name]));
  const needle = filter.query.trim().toLowerCase();
  const { from, to } = rangeDates(filter.range, today, filter);
  return transactions.filter((item) => {
    if (filter.type !== "all" && item.type !== filter.type) return false;
    if (
      filter.categoryIds.length &&
      !filter.categoryIds.includes(item.categoryId)
    )
      return false;
    if (from && item.transactionDate < from) return false;
    if (to && item.transactionDate > to) return false;
    if (!needle) return true;
    return [
      item.note,
      names.get(item.categoryId) ?? "",
      String(item.amount),
      formatNumber(item.amount),
    ].some((text) => text.toLowerCase().includes(needle));
  });
}

export function groupByDay(transactions: Transaction[]) {
  const days: { date: string; spent: number; data: Transaction[] }[] = [];
  for (const item of transactions) {
    let day = days.at(-1);
    if (day?.date !== item.transactionDate) {
      day = { date: item.transactionDate, spent: 0, data: [] };
      days.push(day);
    }
    day.data.push(item);
    if (item.type === "expense") day.spent += item.amount;
  }
  return days;
}

// One total per calendar day of the month; index 0 is the 1st.
export function dailySpending(transactions: Transaction[], month: string) {
  const days = new Array<number>(daysInMonth(month)).fill(0);
  for (const item of transactions)
    if (item.type === "expense" && monthOf(item.transactionDate) === month)
      days[dayOf(item.transactionDate) - 1] += item.amount;
  return days;
}

// A round axis: 0, one or more even steps, and room for the highest bar.
export function chartScale(highest: number) {
  const steps = [
    20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000,
    10_000_000, 20_000_000, 50_000_000, 100_000_000, 200_000_000, 500_000_000,
  ];
  const step = steps.find((item) => highest <= item * 3) ?? 1_000_000_000;
  const top = Math.max(1, Math.ceil(highest / step)) * step;
  return {
    top,
    ticks: Array.from({ length: top / step + 1 }, (_, index) => index * step),
  };
}
