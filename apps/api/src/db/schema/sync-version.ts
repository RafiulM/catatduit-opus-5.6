import { sql } from "drizzle-orm";
import { bigint, pgEnum, pgSequence } from "drizzle-orm/pg-core";
import { BUDGET_PERIODS, TRANSACTION_TYPES } from "@starter/shared/categories";

export const transactionType = pgEnum("transaction_type", TRANSACTION_TYPES);
export const budgetPeriod = pgEnum("budget_period", BUDGET_PERIODS);

// Every insert or update of a synced row takes the next number. A phone that
// remembers the highest version it has seen asks only for rows above it.
export const syncVersionSeq = pgSequence("sync_version_seq");
export const nextSyncVersion = sql`nextval('sync_version_seq')`;

export const syncVersion = () =>
  bigint("version", { mode: "number" }).default(nextSyncVersion).notNull();
