import { and, asc, count, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import type { SyncPullDto } from "@starter/shared/types";
import type {
  PullChangesInput,
  PushChangesInput,
} from "@starter/shared/validators/sync";
import { db } from "../db";
import {
  budgets,
  categories,
  nextSyncVersion,
  transactions,
} from "../db/schema";
import { HttpError } from "../lib/http-error";

// A phone keeps its own copy of the data and works without a connection. This
// service stores what it sends and answers what changed since it last asked.
//
// - The last write to reach the server wins.
// - Versions grow with every write. pushChanges holds a per-user lock, so one
//   account's versions become visible in order and a cursor never skips a row.

// Ceilings against runaway clients, far above personal use.
const MAX_TRANSACTIONS = 100_000;
const MAX_CATEGORIES = 200;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const excluded = (column: string) => sql.raw(`excluded.${column}`);

export async function pushChanges(userId: string, changes: PushChangesInput) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`,
    );
    // Categories first: a transaction in the same push may use a new one.
    await saveCategories(tx, userId, changes.categories);
    await saveTransactions(tx, userId, changes.transactions);
    await saveBudgets(tx, userId, changes.budgets);
    return {
      applied:
        changes.categories.length +
        changes.transactions.length +
        changes.budgets.length,
    };
  });
}

async function saveCategories(
  tx: Tx,
  userId: string,
  items: PushChangesInput["categories"],
) {
  if (!items.length) return;
  const saved = await tx
    .insert(categories)
    .values(items.map((item) => ({ ...item, userId })))
    .onConflictDoUpdate({
      target: categories.id,
      set: {
        name: excluded("name"),
        type: excluded("type"),
        icon: excluded("icon"),
        color: excluded("color"),
        isArchived: excluded("is_archived"),
        updatedAt: new Date(),
        version: nextSyncVersion,
      },
      // Built-in categories and other accounts' categories stay untouched.
      setWhere: eq(categories.userId, userId),
    })
    .returning({ id: categories.id });
  if (saved.length !== items.length)
    throw new HttpError(
      422,
      "UNKNOWN_CATEGORY",
      "A category cannot be changed by this account.",
    );
  const [{ total }] = await tx
    .select({ total: count() })
    .from(categories)
    .where(eq(categories.userId, userId));
  if (total > MAX_CATEGORIES)
    throw new HttpError(409, "LIMIT_REACHED", "Too many categories.");
}

async function saveTransactions(
  tx: Tx,
  userId: string,
  items: PushChangesInput["transactions"],
) {
  if (!items.length) return;
  const categoryIds = [...new Set(items.map((item) => item.categoryId))];
  const usable = await tx
    .select({ id: categories.id, type: categories.type })
    .from(categories)
    .where(
      and(
        inArray(categories.id, categoryIds),
        or(isNull(categories.userId), eq(categories.userId, userId)),
      ),
    );
  const typeOf = new Map(usable.map((item) => [item.id, item.type]));
  if (items.some((item) => typeOf.get(item.categoryId) !== item.type))
    throw new HttpError(
      422,
      "UNKNOWN_CATEGORY",
      "A transaction uses a category this account does not have.",
    );

  await tx
    .insert(transactions)
    .values(
      items.map(({ deleted, createdAt, ...item }) => ({
        ...item,
        userId,
        createdAt: new Date(createdAt),
        deletedAt: deleted ? new Date() : null,
      })),
    )
    .onConflictDoUpdate({
      target: [transactions.userId, transactions.clientId],
      set: {
        categoryId: excluded("category_id"),
        type: excluded("type"),
        amount: excluded("amount"),
        note: excluded("note"),
        transactionDate: excluded("transaction_date"),
        deletedAt: excluded("deleted_at"),
        updatedAt: new Date(),
        version: nextSyncVersion,
      },
    });
  const [{ total }] = await tx
    .select({ total: count() })
    .from(transactions)
    .where(eq(transactions.userId, userId));
  if (total > MAX_TRANSACTIONS)
    throw new HttpError(409, "LIMIT_REACHED", "Too many transactions.");
}

async function saveBudgets(
  tx: Tx,
  userId: string,
  items: PushChangesInput["budgets"],
) {
  if (!items.length) return;
  await tx
    .insert(budgets)
    .values(items.map((item) => ({ ...item, userId })))
    .onConflictDoUpdate({
      target: [budgets.userId, budgets.period],
      set: {
        amount: excluded("amount"),
        isActive: excluded("is_active"),
        updatedAt: new Date(),
        version: nextSyncVersion,
      },
    });
}

export async function pullChanges(
  userId: string,
  { cursor, limit }: PullChangesInput,
): Promise<SyncPullDto> {
  // One snapshot for the three reads: a push landing between them must not
  // move the cursor past a row this response does not contain.
  return db.transaction(
    async (tx) => {
      const categoryRows = await tx
        .select()
        .from(categories)
        .where(
          and(eq(categories.userId, userId), gt(categories.version, cursor)),
        )
        .orderBy(asc(categories.version))
        .limit(limit + 1);
      const transactionRows = await tx
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, userId),
            gt(transactions.version, cursor),
          ),
        )
        .orderBy(asc(transactions.version))
        .limit(limit + 1);
      const budgetRows = await tx
        .select()
        .from(budgets)
        .where(and(eq(budgets.userId, userId), gt(budgets.version, cursor)))
        .orderBy(asc(budgets.version))
        .limit(limit + 1);

      // The page is the `limit` oldest changes across the three tables.
      const versions = [...categoryRows, ...transactionRows, ...budgetRows]
        .map((row) => row.version)
        .sort((a, b) => a - b);
      const last = versions[Math.min(limit, versions.length) - 1] ?? cursor;
      const inPage = (row: { version: number }) => row.version <= last;

      return {
        data: {
          categories: categoryRows
            .filter(inPage)
            .map(({ id, name, type, icon, color, isArchived }) => ({
              id,
              name,
              type,
              icon,
              color,
              isArchived,
            })),
          transactions: transactionRows.filter(inPage).map((row) => ({
            clientId: row.clientId,
            type: row.type,
            categoryId: row.categoryId,
            amount: row.amount,
            note: row.note,
            transactionDate: row.transactionDate,
            createdAt: row.createdAt.toISOString(),
            deleted: row.deletedAt !== null,
          })),
          budgets: budgetRows
            .filter(inPage)
            .map(({ period, amount, isActive }) => ({
              period,
              amount,
              isActive,
            })),
        },
        meta: { cursor: last, hasMore: versions.length > limit },
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}
