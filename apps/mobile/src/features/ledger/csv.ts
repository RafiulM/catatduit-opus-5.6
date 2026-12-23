import type { Category, Transaction } from "./types";

export const CSV_COLUMNS = [
  "Tanggal",
  "Jenis",
  "Kategori",
  "Nominal",
  "Catatan",
] as const;

export function csvRows(transactions: Transaction[], categories: Category[]) {
  const names = new Map(categories.map((item) => [item.id, item.name]));
  return transactions.map((item) => ({
    id: item.clientId,
    cells: [
      item.transactionDate,
      item.type === "income" ? "Masuk" : "Keluar",
      names.get(item.categoryId) ?? "Lainnya",
      String(item.amount),
      item.note,
    ],
  }));
}

// A note such as "=1+1" would run as a formula in Excel or Google Sheets; the
// leading apostrophe makes it plain text.
function escapeCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: ReturnType<typeof csvRows>) {
  const lines = [CSV_COLUMNS, ...rows.map((row) => row.cells)];
  // The byte-order mark tells Excel the file is UTF-8.
  return `\uFEFF${lines.map((cells) => cells.map(escapeCell).join(",")).join("\r\n")}\r\n`;
}
