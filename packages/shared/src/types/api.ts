// The JSON contract between the API and the mobile app. Timestamps cross the wire
// as ISO strings, so these are the shapes the app actually receives.
import type {
  BudgetChange,
  CategoryChange,
  TransactionChange,
} from "../validators/sync";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: { field: string; message: string }[];
  };
};

export type PageMeta = { limit: number; offset: number; hasMore: boolean };

export type Paginated<T> = { data: T[]; meta: PageMeta };

export type DataResponse<T> = { data: T };

export type NoteDto = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminNoteDto = NoteDto & { ownerName: string; ownerEmail: string };

// GET /api/sync: rows changed after `cursor`, oldest change first. Deleted
// transactions stay in the feed with `deleted: true`, so other phones drop them.
export type SyncPullDto = {
  data: {
    categories: CategoryChange[];
    transactions: TransactionChange[];
    budgets: BudgetChange[];
  };
  meta: { cursor: number; hasMore: boolean };
};

// POST /api/sync: how many changes were stored.
export type SyncPushDto = { data: { applied: number } };
