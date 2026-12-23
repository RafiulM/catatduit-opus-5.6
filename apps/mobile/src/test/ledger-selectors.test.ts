import { describe, expect, it } from "@jest/globals";
import { DEFAULT_CATEGORIES } from "@starter/shared/categories";
import { csvRows, toCsv } from "@/features/ledger/csv";
import {
  allCategories,
  budgetUsage,
  chartScale,
  dailySpending,
  filterHistory,
  groupByDay,
  monthSummary,
  newestFirst,
  spendingByCategory,
  spendingNotice,
  type HistoryFilter,
} from "@/features/ledger/selectors";
import type { Budgets, Transaction } from "@/features/ledger/types";

const TODAY = "2026-12-22";
const id = (name: string) =>
  DEFAULT_CATEGORIES.find((item) => item.name === name)!.id;
const categories = allCategories([]);

let count = 0;
function entry(change: Partial<Transaction>): Transaction {
  count += 1;
  return {
    clientId: String(count),
    type: "expense",
    categoryId: id("Makan"),
    amount: 10_000,
    note: "",
    transactionDate: TODAY,
    createdAt: `2026-12-22T05:${String(count).padStart(2, "0")}:00.000Z`,
    deleted: false,
    pending: false,
    edits: 0,
    ...change,
  };
}

const salary = (amount: number) =>
  entry({
    type: "income",
    categoryId: id("Gaji"),
    amount,
    transactionDate: "2026-12-01",
  });

const budgets = (daily = 0, monthly = 0): Budgets => ({
  daily: {
    period: "daily",
    amount: daily,
    isActive: daily > 0,
    pending: false,
    edits: 0,
  },
  monthly: {
    period: "monthly",
    amount: monthly,
    isActive: monthly > 0,
    pending: false,
    edits: 0,
  },
});

function noticeFor(transactions: Transaction[], limits = budgets()) {
  return spendingNotice(
    monthSummary(transactions, "2026-12"),
    budgetUsage(limits, transactions, TODAY),
  );
}

describe("totals", () => {
  it("sums one month and ignores the others", () => {
    const summary = monthSummary(
      [
        salary(1_000_000),
        entry({ amount: 250_000 }),
        entry({ amount: 999_999, transactionDate: "2026-11-30" }),
      ],
      "2026-12",
    );
    expect(summary).toMatchObject({
      income: 1_000_000,
      spent: 250_000,
      remaining: 750_000,
      percent: 25,
      level: "normal",
    });
  });

  it("ranks categories by spending and leaves out income and unused ones", () => {
    const shares = spendingByCategory(
      [
        salary(5_000_000),
        entry({ amount: 10_000 }),
        entry({ amount: 15_000 }),
        entry({ amount: 90_000, categoryId: id("Tagihan") }),
      ],
      categories,
    );
    expect(shares.map((item) => [item.name, item.value])).toEqual([
      ["Tagihan", 90_000],
      ["Makan", 25_000],
    ]);
  });

  it("puts every day of the month in the chart", () => {
    const days = dailySpending(
      [entry({ amount: 5_000, transactionDate: "2026-02-28" })],
      "2026-02",
    );
    expect(days).toHaveLength(28);
    expect(days[27]).toBe(5_000);
    expect(chartScale(843_000)).toEqual({
      top: 1_000_000,
      ticks: [0, 500_000, 1_000_000],
    });
    expect(chartScale(0).top).toBeGreaterThan(0);
  });
});

describe("the warning on the home screen", () => {
  it("appears at 80% of income and turns red past it", () => {
    expect(noticeFor([salary(100_000), entry({ amount: 79_000 })])).toEqual({
      level: "normal",
      text: "79% terpakai",
    });
    expect(noticeFor([salary(100_000), entry({ amount: 80_000 })])).toEqual({
      level: "caution",
      text: "Hampir boncos, 80%",
    });
    expect(noticeFor([salary(100_000), entry({ amount: 100_001 })])).toEqual({
      level: "over",
      text: "Boncos, 100%",
    });
  });

  it("does not call spending without income boncos", () => {
    expect(noticeFor([entry({ amount: 80_000 })])).toEqual({
      level: "normal",
      text: "Belum ada pemasukan",
    });
  });

  it("names the limit that is closest", () => {
    const spending = [salary(9_000_000), entry({ amount: 90_000 })];
    expect(noticeFor(spending, budgets(100_000, 100_000)).text).toBe(
      "Batas harian 90%",
    );
    expect(noticeFor(spending, budgets(50_000)).text).toBe(
      "Lewat batas harian",
    );
    // A day from last week does not count toward today's limit.
    const earlier = entry({ amount: 90_000, transactionDate: "2026-12-10" });
    expect(
      noticeFor([salary(9_000_000), earlier], budgets(100_000)).level,
    ).toBe("normal");
  });
});

describe("history", () => {
  const all: HistoryFilter = {
    query: "",
    type: "all",
    categoryIds: [],
    range: "all",
    from: "2026-12-01",
    to: TODAY,
  };
  const items = [
    entry({ note: "Isi bensin", amount: 35_000, categoryId: id("Transport") }),
    entry({ note: "Kopi", transactionDate: "2026-12-16" }),
    entry({ note: "Bakso", transactionDate: "2026-12-15" }),
    salary(6_000_000),
  ];
  const notes = (filter: Partial<HistoryFilter>) =>
    filterHistory(items, categories, { ...all, ...filter }, TODAY).map(
      (item) => item.note || item.type,
    );

  it("finds entries by note, category, and amount", () => {
    expect(notes({ query: "BENSIN" })).toEqual(["Isi bensin"]);
    expect(notes({ query: "transport" })).toEqual(["Isi bensin"]);
    expect(notes({ query: "35000" })).toEqual(["Isi bensin"]);
    expect(notes({ query: "35.000" })).toEqual(["Isi bensin"]);
    expect(notes({ query: "zzz" })).toEqual([]);
  });

  it("filters by kind, category, and dates", () => {
    expect(notes({ type: "income" })).toEqual(["income"]);
    expect(notes({ categoryIds: [id("Makan")] })).toEqual(["Kopi", "Bakso"]);
    // Seven days including today: the 16th is in, the 15th is out.
    expect(notes({ range: "week" })).toEqual(["Isi bensin", "Kopi"]);
    expect(
      notes({ range: "custom", from: "2026-12-15", to: "2026-12-15" }),
    ).toEqual(["Bakso"]);
  });

  it("orders by day, then by the latest entry, without deleted ones", () => {
    const older = entry({ note: "lama", transactionDate: "2026-12-01" });
    const first = entry({ note: "pagi" });
    const second = entry({ note: "siang" });
    const gone = entry({ note: "hapus", deleted: true });
    const sorted = newestFirst([older, first, gone, second]);
    expect(sorted.map((item) => item.note)).toEqual(["siang", "pagi", "lama"]);
    expect(groupByDay(sorted).map((day) => [day.date, day.spent])).toEqual([
      [TODAY, 20_000],
      ["2026-12-01", 10_000],
    ]);
  });
});

describe("CSV export", () => {
  it("quotes special characters and defuses formulas", () => {
    const csv = toCsv(
      csvRows(
        [
          entry({ note: 'Kado "Ibu", besar', amount: 175_000 }),
          entry({ note: "=1+1" }),
        ],
        categories,
      ),
    );
    expect(csv).toBe(
      [
        "\uFEFFTanggal,Jenis,Kategori,Nominal,Catatan",
        '2026-12-22,Keluar,Makan,175000,"Kado ""Ibu"", besar"',
        "2026-12-22,Keluar,Makan,10000,'=1+1",
        "",
      ].join("\r\n"),
    );
  });
});
