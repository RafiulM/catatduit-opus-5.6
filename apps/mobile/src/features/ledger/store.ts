import { randomUUID } from "expo-crypto";
import { create } from "zustand";
import type { SyncPullDto } from "@starter/shared/types";
import {
  PUSH_LIMITS,
  type CategoryChange,
  type PushChangesInput,
  type TransactionChange,
} from "@starter/shared/validators/sync";
import { EMPTY_META, storage, type Meta } from "./storage";
import type {
  Account,
  Budget,
  BudgetPeriod,
  Budgets,
  CustomCategory,
  Transaction,
} from "./types";

// Local first: screens read and write here, with or without a connection or an
// account. sync.ts exchanges the pending rows with the API in the background.
//
// Screens use the hooks in hooks.ts to read and the functions below to write.

export type SyncStatus =
  "idle" | "syncing" | "offline" | "error" | "signed-out";

type Ledger = Meta & {
  // Includes deletions the server has not confirmed yet (`deleted: true`).
  transactions: Transaction[];
  categories: CustomCategory[];
  budgets: Budgets;
  status: SyncStatus;
};

const noBudget = (period: BudgetPeriod): Budget => ({
  period,
  amount: 0,
  isActive: false,
  pending: false,
  edits: 0,
});

const emptyBudgets = (): Budgets => ({
  daily: noBudget("daily"),
  monthly: noBudget("monthly"),
});

function load(): Ledger {
  const { meta, transactions, categories, budgets } = storage.load();
  return {
    ...meta,
    transactions,
    categories,
    budgets: {
      ...emptyBudgets(),
      ...Object.fromEntries(budgets.map((item) => [item.period, item])),
    },
    status: "idle",
  };
}

export const useLedger = create<Ledger>(load);
const { getState: get, setState: set } = useLedger;

// sync.ts listens here, so writing never waits for the network.
const listeners = new Set<() => void>();
export function onLocalChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const changed = () => listeners.forEach((listener) => listener());

function setMeta(patch: Partial<Meta>) {
  const { account, cursor, lastSyncedAt, inviteDismissed } = {
    ...get(),
    ...patch,
  };
  storage.putMeta({ account, cursor, lastSyncedAt, inviteDismissed });
  set(patch);
}

function replace<T>(items: T[], next: T, same: (item: T) => boolean) {
  return items.some(same)
    ? items.map((item) => (same(item) ? next : item))
    : [next, ...items];
}

// --- Transactions -----------------------------------------------------------

function putTransaction(change: TransactionChange) {
  const current = get().transactions.find(
    (item) => item.clientId === change.clientId,
  );
  const next: Transaction = {
    ...change,
    pending: true,
    edits: (current?.edits ?? 0) + 1,
  };
  storage.put("transaction", next.clientId, next);
  set({
    transactions: replace(
      get().transactions,
      next,
      (item) => item.clientId === next.clientId,
    ),
  });
  changed();
  return next;
}

export type TransactionInput = Pick<
  TransactionChange,
  "type" | "categoryId" | "amount" | "note" | "transactionDate"
>;

export function addTransaction(input: TransactionInput) {
  return putTransaction({
    ...input,
    note: input.note.trim(),
    clientId: randomUUID(),
    createdAt: new Date().toISOString(),
    deleted: false,
  });
}

export function updateTransaction(
  transaction: Transaction,
  input: TransactionInput,
) {
  return putTransaction({
    ...toChange(transaction),
    ...input,
    note: input.note.trim(),
  });
}

export function deleteTransaction(transaction: Transaction) {
  // Without an account no other phone knows about it: just drop the row.
  if (!get().account) {
    storage.remove("transaction", transaction.clientId);
    set({
      transactions: get().transactions.filter(
        (item) => item.clientId !== transaction.clientId,
      ),
    });
    return;
  }
  putTransaction({ ...toChange(transaction), deleted: true });
}

// Undo for an edit or a deletion: puts back the version from before.
export function restoreTransaction(previous: Transaction) {
  putTransaction({ ...toChange(previous), deleted: false });
}

// --- Categories -------------------------------------------------------------

function putCategory(change: CategoryChange) {
  const current = get().categories.find((item) => item.id === change.id);
  const next: CustomCategory = {
    ...change,
    pending: true,
    edits: (current?.edits ?? 0) + 1,
  };
  storage.put("category", next.id, next);
  set({
    categories: current
      ? get().categories.map((item) => (item.id === next.id ? next : item))
      : [...get().categories, next],
  });
  changed();
}

export type CategoryInput = Pick<
  CategoryChange,
  "name" | "type" | "icon" | "color"
>;

export function addCategory(input: CategoryInput) {
  putCategory({
    ...input,
    name: input.name.trim(),
    id: randomUUID(),
    isArchived: false,
  });
}

export function updateCategory(
  id: string,
  patch: Partial<Omit<CategoryChange, "id">>,
) {
  const current = get().categories.find((item) => item.id === id);
  if (current) putCategory({ ...toChange(current), ...patch });
}

// --- Budgets ----------------------------------------------------------------

export function saveBudget(
  period: BudgetPeriod,
  { amount, isActive }: Pick<Budget, "amount" | "isActive">,
) {
  const next: Budget = {
    period,
    amount,
    isActive,
    pending: true,
    edits: get().budgets[period].edits + 1,
  };
  storage.put("budget", period, next);
  set({ budgets: { ...get().budgets, [period]: next } });
  changed();
}

export function dismissInvite() {
  setMeta({ inviteDismissed: true });
}

// --- Account ----------------------------------------------------------------

// Called when a session appears. Entries made before signing in stay and go to
// the new account; another account's data is never mixed in.
export function linkAccount(account: Account) {
  const current = get().account;
  if (current && current.id !== account.id) clearLedger();
  if (
    current?.id === account.id &&
    current.name === account.name &&
    current.email === account.email
  )
    return;
  setMeta({
    account: { id: account.id, name: account.name, email: account.email },
  });
}

// Signing out leaves nothing behind for the next person on this phone.
export function clearLedger() {
  storage.clear();
  set({
    ...EMPTY_META,
    transactions: [],
    categories: [],
    budgets: emptyBudgets(),
    status: "idle",
  });
}

// --- Sync -------------------------------------------------------------------

export function setSyncStatus(status: SyncStatus) {
  if (get().status !== status) set({ status });
}

type Synced = { pending: boolean; edits: number };

// The API's strict schemas refuse fields that only matter on the phone.
function toChange<T extends Synced>(row: T): Omit<T, keyof Synced> {
  const change: Partial<T> = { ...row };
  delete change.pending;
  delete change.edits;
  return change as Omit<T, keyof Synced>;
}

export type PushBatch = {
  changes: PushChangesInput;
  // `edits` of each row at the moment it was read.
  sent: Map<string, number>;
};

// The next pending rows, oldest first, or null when everything is confirmed.
// New categories travel before or with the transactions that use them.
export function nextPushBatch(): PushBatch | null {
  const { categories, transactions, budgets } = get();
  const pendingCategories = categories.filter((item) => item.pending);
  const categoryBatch = pendingCategories.slice(0, PUSH_LIMITS.categories);
  const transactionBatch =
    pendingCategories.length > categoryBatch.length
      ? []
      : transactions
          .filter((item) => item.pending)
          .slice(-PUSH_LIMITS.transactions)
          .reverse();
  const budgetBatch = Object.values(budgets).filter((item) => item.pending);
  if (!categoryBatch.length && !transactionBatch.length && !budgetBatch.length)
    return null;
  return {
    changes: {
      categories: categoryBatch.map(toChange),
      transactions: transactionBatch.map(toChange),
      budgets: budgetBatch.map(toChange),
    },
    sent: new Map([
      ...categoryBatch.map((item) => [item.id, item.edits] as const),
      ...transactionBatch.map((item) => [item.clientId, item.edits] as const),
      ...budgetBatch.map((item) => [item.period, item.edits] as const),
    ]),
  };
}

export function markPushed({ sent }: PushBatch) {
  const confirmed = (id: string, row: Synced) =>
    row.pending && sent.get(id) === row.edits;
  storage.batch(() => {
    const { categories, transactions, budgets } = get();

    const nextTransactions: Transaction[] = [];
    for (const item of transactions) {
      if (!confirmed(item.clientId, item)) {
        nextTransactions.push(item);
      } else if (item.deleted) {
        storage.remove("transaction", item.clientId);
      } else {
        const row = { ...item, pending: false };
        storage.put("transaction", row.clientId, row);
        nextTransactions.push(row);
      }
    }

    const nextCategories = categories.map((item) => {
      if (!confirmed(item.id, item)) return item;
      const row = { ...item, pending: false };
      storage.put("category", row.id, row);
      return row;
    });

    const nextBudgets = { ...budgets };
    for (const item of Object.values(budgets)) {
      if (!confirmed(item.period, item)) continue;
      const row = { ...item, pending: false };
      storage.put("budget", row.period, row);
      nextBudgets[row.period] = row;
    }

    set({
      transactions: nextTransactions,
      categories: nextCategories,
      budgets: nextBudgets,
    });
  });
}

// Adds one page of the account's changes. A row edited here and not sent yet
// keeps the local version: it is pushed next and becomes the latest.
export function applyPull({ data, meta }: SyncPullDto) {
  storage.batch(() => {
    const transactions = new Map(
      get().transactions.map((item) => [item.clientId, item]),
    );
    for (const change of data.transactions) {
      const current = transactions.get(change.clientId);
      if (current?.pending) continue;
      if (change.deleted) {
        transactions.delete(change.clientId);
        storage.remove("transaction", change.clientId);
        continue;
      }
      const row = { ...change, pending: false, edits: current?.edits ?? 0 };
      transactions.set(change.clientId, row);
      storage.put("transaction", change.clientId, row);
    }

    const categories = new Map(get().categories.map((item) => [item.id, item]));
    for (const change of data.categories) {
      const current = categories.get(change.id);
      if (current?.pending) continue;
      const row = { ...change, pending: false, edits: current?.edits ?? 0 };
      categories.set(change.id, row);
      storage.put("category", change.id, row);
    }

    const budgets = { ...get().budgets };
    for (const change of data.budgets) {
      const current = budgets[change.period];
      if (current.pending) continue;
      const row = { ...change, pending: false, edits: current.edits };
      budgets[change.period] = row;
      storage.put("budget", change.period, row);
    }

    set({
      transactions: [...transactions.values()],
      categories: [...categories.values()],
      budgets,
    });
    setMeta({ cursor: meta.cursor });
  });
}

export function markSynced() {
  setMeta({ lastSyncedAt: new Date().toISOString() });
}
