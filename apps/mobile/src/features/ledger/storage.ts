import { openDatabaseSync } from "expo-sqlite";
import type { Account, Budget, CustomCategory, Transaction } from "./types";

// The phone's own copy, in SQLite. Every row is stored as JSON under its kind and
// id: the app always loads all of it (a few thousand small rows), so there is
// nothing to query. Calls are synchronous: an entry is on disk before the screen
// says it is saved.

type Rows = {
  transaction: Transaction;
  category: CustomCategory;
  budget: Budget;
};
type Kind = keyof Rows;

export type Meta = {
  account: Account | null;
  // How far this phone has read the account's changes (GET /api/sync).
  cursor: number;
  lastSyncedAt: string | null;
  inviteDismissed: boolean;
};

export const EMPTY_META: Meta = {
  account: null,
  cursor: 0,
  lastSyncedAt: null,
  inviteDismissed: false,
};

const db = openDatabaseSync("catat-duit.db");
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS ledger (
    kind TEXT NOT NULL,
    id TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (kind, id)
  );
`);

function all<K extends Kind>(kind: K) {
  return db
    .getAllSync<{ value: string }>("SELECT value FROM ledger WHERE kind = ?", [
      kind,
    ])
    .map((row) => JSON.parse(row.value) as Rows[K]);
}

export const storage = {
  load() {
    const meta = db.getFirstSync<{ value: string }>(
      "SELECT value FROM ledger WHERE kind = 'meta'",
    );
    return {
      meta: { ...EMPTY_META, ...(meta ? JSON.parse(meta.value) : {}) } as Meta,
      transactions: all("transaction"),
      categories: all("category"),
      budgets: all("budget"),
    };
  },
  put<K extends Kind>(kind: K, id: string, value: Rows[K]) {
    db.runSync(
      "INSERT OR REPLACE INTO ledger (kind, id, value) VALUES (?, ?, ?)",
      [kind, id, JSON.stringify(value)],
    );
  },
  remove(kind: Kind, id: string) {
    db.runSync("DELETE FROM ledger WHERE kind = ? AND id = ?", [kind, id]);
  },
  putMeta(meta: Meta) {
    db.runSync(
      "INSERT OR REPLACE INTO ledger (kind, id, value) VALUES ('meta', 'meta', ?)",
      [JSON.stringify(meta)],
    );
  },
  clear() {
    db.runSync("DELETE FROM ledger");
  },
  // All or nothing: a half-applied sync page must not survive a crash.
  batch(task: () => void) {
    db.withTransactionSync(task);
  },
};
