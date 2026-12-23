import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { DEFAULT_CATEGORIES } from "@starter/shared/categories";
import { allCategories, newestFirst } from "./selectors";
import { useLedger } from "./store";
import type { Category, Transaction } from "./types";

// How screens read the phone's data. They re-render when it changes, whether the
// change was made here or arrived from the account.

export function useTransactions() {
  const transactions = useLedger((state) => state.transactions);
  return useMemo(() => newestFirst(transactions), [transactions]);
}

export function useCategories() {
  const custom = useLedger((state) => state.categories);
  return useMemo(() => allCategories(custom), [custom]);
}

// The category of an entry. One that has not arrived yet shows as "Lainnya".
export function useCategoryOf() {
  const categories = useCategories();
  return useMemo(() => {
    const byId = new Map(categories.map((item) => [item.id, item]));
    return ({ categoryId, type }: Pick<Transaction, "categoryId" | "type">) =>
      byId.get(categoryId) ??
      ({
        ...DEFAULT_CATEGORIES.findLast((item) => item.type === type)!,
        isArchived: false,
        isDefault: true,
      } satisfies Category);
  }, [categories]);
}

export const useBudgets = () => useLedger((state) => state.budgets);
export const useAccount = () => useLedger((state) => state.account);

export function usePendingCount() {
  return useLedger(
    (state) =>
      state.transactions.filter((item) => item.pending).length +
      state.categories.filter((item) => item.pending).length +
      Object.values(state.budgets).filter((item) => item.pending).length,
  );
}

export function useSyncState() {
  return useLedger(
    useShallow((state) => ({
      status: state.status,
      lastSyncedAt: state.lastSyncedAt,
      inviteDismissed: state.inviteDismissed,
    })),
  );
}
