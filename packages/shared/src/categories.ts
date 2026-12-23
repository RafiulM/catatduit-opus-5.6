// Categories shared by the API (seeded rows, validation) and the mobile app
// (what a brand-new, signed-out phone shows). Both sides must agree on the ids:
// a transaction recorded offline refers to them before it reaches the server.

export const TRANSACTION_TYPES = ["expense", "income"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const BUDGET_PERIODS = ["daily", "monthly"] as const;
export type BudgetPeriod = (typeof BUDGET_PERIODS)[number];

// Lucide icon names. The app maps each one to a component in
// apps/mobile/src/components/category-icon.tsx.
export const CATEGORY_ICONS = [
  "utensils",
  "bike",
  "shopping-basket",
  "receipt-text",
  "popcorn",
  "heart-pulse",
  "house",
  "shapes",
  "banknote",
  "sparkles",
  "gift",
  "paw-print",
  "baby",
  "graduation-cap",
  "hand-heart",
  "coffee",
  "fuel",
  "wifi",
  "shirt",
  "dumbbell",
  "plane",
  "book-open",
  "gamepad-2",
  "hammer",
  "sprout",
  "store",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

// Every color carries dark text (#001F1F) at 4.5:1 or better.
export const CATEGORY_COLORS = {
  limau: "#D0FF64",
  hijauMuda: "#A9EBA9",
  toska: "#51E0CD",
  hijau: "#32AF97",
  biruMuda: "#67E2EB",
  biru: "#5DB3E1",
  ungu: "#B0B0FF",
  merahMuda: "#FAB8FF",
  terakota: "#E69D74",
  kuning: "#FFDD99",
  abu: "#C4CCCC",
} as const;
export type CategoryColor =
  (typeof CATEGORY_COLORS)[keyof typeof CATEGORY_COLORS];

export type DefaultCategory = {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIcon;
  color: CategoryColor;
};

// Fixed ids: drizzle/0002_seed_default_categories.sql inserts the same rows.
const id = (suffix: string) => `c0000000-0000-4000-8000-0000000000${suffix}`;

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  {
    id: id("01"),
    name: "Makan",
    type: "expense",
    icon: "utensils",
    color: CATEGORY_COLORS.limau,
  },
  {
    id: id("02"),
    name: "Transport",
    type: "expense",
    icon: "bike",
    color: CATEGORY_COLORS.biruMuda,
  },
  {
    id: id("03"),
    name: "Belanja",
    type: "expense",
    icon: "shopping-basket",
    color: CATEGORY_COLORS.merahMuda,
  },
  {
    id: id("04"),
    name: "Tagihan",
    type: "expense",
    icon: "receipt-text",
    color: CATEGORY_COLORS.ungu,
  },
  {
    id: id("05"),
    name: "Hiburan",
    type: "expense",
    icon: "popcorn",
    color: CATEGORY_COLORS.kuning,
  },
  {
    id: id("06"),
    name: "Kesehatan",
    type: "expense",
    icon: "heart-pulse",
    color: CATEGORY_COLORS.hijau,
  },
  {
    id: id("07"),
    name: "Rumah",
    type: "expense",
    icon: "house",
    color: CATEGORY_COLORS.terakota,
  },
  {
    id: id("08"),
    name: "Lainnya",
    type: "expense",
    icon: "shapes",
    color: CATEGORY_COLORS.abu,
  },
  {
    id: id("11"),
    name: "Gaji",
    type: "income",
    icon: "banknote",
    color: CATEGORY_COLORS.toska,
  },
  {
    id: id("12"),
    name: "Bonus",
    type: "income",
    icon: "sparkles",
    color: CATEGORY_COLORS.hijauMuda,
  },
  {
    id: id("13"),
    name: "Hadiah",
    type: "income",
    icon: "gift",
    color: CATEGORY_COLORS.biru,
  },
  {
    id: id("14"),
    name: "Lainnya",
    type: "income",
    icon: "shapes",
    color: CATEGORY_COLORS.abu,
  },
];
