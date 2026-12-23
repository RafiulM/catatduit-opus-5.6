// Rupiah without decimals: Rp1.234.567.
export function formatNumber(value: number) {
  return String(Math.abs(Math.round(value))).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
}

export function formatRupiah(value: number) {
  return `${value < 0 ? "-" : ""}Rp${formatNumber(value)}`;
}

// 4.538.000 → "4,5jt", 85.000 → "85rb". For chart axes and shortcuts.
export function formatCompact(value: number) {
  if (value >= 1_000_000)
    return `${String(Math.round(value / 100_000) / 10).replace(".", ",")}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return String(value);
}
