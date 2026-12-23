import type { BudgetPeriod, TransactionType } from "@starter/shared/categories";
import type {
  BudgetChange,
  CategoryChange,
  TransactionChange,
} from "@starter/shared/validators/sync";

// The phone keeps the API's own shapes, plus what it needs to send them later.
// `pending`: the server has not confirmed this version yet.
// `edits`: grows with every local change, so a change made while an older version
// is on its way stays pending.
export type Local<T> = T & { pending: boolean; edits: number };

export type Transaction = Local<TransactionChange>;
export type CustomCategory = Local<CategoryChange>;
export type Budget = Local<BudgetChange>;
export type Budgets = Record<BudgetPeriod, Budget>;

// Built-in and custom categories, as screens see them.
export type Category = Omit<CategoryChange, "isArchived"> & {
  isArchived: boolean;
  isDefault: boolean;
};

// Whose data is on this phone. null: nobody signed in yet.
export type Account = { id: string; name: string; email: string };

export type { BudgetPeriod, TransactionType };
