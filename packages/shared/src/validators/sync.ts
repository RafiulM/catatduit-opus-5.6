import { z } from "zod";
import {
  BUDGET_PERIODS,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  TRANSACTION_TYPES,
  type CategoryColor,
} from "../categories";

// Limits the app's forms enforce too, so a saved entry is never refused later.
export const MAX_AMOUNT = 999_999_999;
export const MAX_NOTE_LENGTH = 60;
export const MAX_CATEGORY_NAME_LENGTH = 14;

// One push stays well under the API's 100 kB body limit.
export const PUSH_LIMITS = {
  categories: 50,
  transactions: 150,
  budgets: BUDGET_PERIODS.length,
} as const;

const colors = Object.values(CATEGORY_COLORS) as [
  CategoryColor,
  ...CategoryColor[],
];

const categoryChangeSchema = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(MAX_CATEGORY_NAME_LENGTH),
    type: z.enum(TRANSACTION_TYPES),
    icon: z.enum(CATEGORY_ICONS),
    color: z.enum(colors),
    isArchived: z.boolean(),
  })
  .strict();

const transactionChangeSchema = z
  .object({
    // Chosen on the phone. Sending the same one again updates the same row, so
    // a retry after a lost response never records a transaction twice.
    clientId: z.uuid(),
    type: z.enum(TRANSACTION_TYPES),
    categoryId: z.uuid(),
    amount: z.number().int().min(1).max(MAX_AMOUNT),
    note: z.string().trim().max(MAX_NOTE_LENGTH),
    transactionDate: z.iso.date(),
    createdAt: z.iso.datetime(),
    deleted: z.boolean(),
  })
  .strict();

const budgetChangeSchema = z
  .object({
    period: z.enum(BUDGET_PERIODS),
    amount: z.number().int().min(0).max(MAX_AMOUNT),
    isActive: z.boolean(),
  })
  .strict()
  .refine(
    (budget) => !budget.isActive || budget.amount > 0,
    "An active budget needs an amount.",
  );

const unique = <T>(items: T[], key: (item: T) => string) =>
  new Set(items.map(key)).size === items.length;

export const pushChangesSchema = z
  .object({
    categories: z
      .array(categoryChangeSchema)
      .max(PUSH_LIMITS.categories)
      .refine((items) => unique(items, (item) => item.id), "Duplicate id.")
      .default([]),
    transactions: z
      .array(transactionChangeSchema)
      .max(PUSH_LIMITS.transactions)
      .refine(
        (items) => unique(items, (item) => item.clientId),
        "Duplicate clientId.",
      )
      .default([]),
    budgets: z
      .array(budgetChangeSchema)
      .max(PUSH_LIMITS.budgets)
      .refine(
        (items) => unique(items, (item) => item.period),
        "Duplicate period.",
      )
      .default([]),
  })
  .strict()
  .refine(
    (changes) =>
      changes.categories.length +
        changes.transactions.length +
        changes.budgets.length >
      0,
    "Send at least one change.",
  );

export const pullChangesSchema = z
  .object({
    // The last `cursor` the phone received; 0 asks for everything.
    cursor: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(500).default(500),
  })
  .strict();

export type CategoryChange = z.infer<typeof categoryChangeSchema>;
export type TransactionChange = z.infer<typeof transactionChangeSchema>;
export type BudgetChange = z.infer<typeof budgetChangeSchema>;
export type PushChangesInput = z.infer<typeof pushChangesSchema>;
export type PullChangesInput = z.infer<typeof pullChangesSchema>;
