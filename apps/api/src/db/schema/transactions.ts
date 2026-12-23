import {
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { categories } from "./categories";
import { syncVersion, transactionType } from "./sync-version";
import { user } from "./user";

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    type: transactionType("type").notNull(),
    // Rupiah, always positive; `type` says which way the money went.
    amount: numeric("amount", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    note: text("note").default("").notNull(),
    // The day the user picked, not a moment in time: no time zone involved.
    transactionDate: date("transaction_date", { mode: "string" }).notNull(),
    // The phone's key for this entry; makes re-sending it harmless.
    clientId: uuid("client_id").notNull(),
    // When it was typed in on the phone.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    // Kept as a marker so the user's other phones learn about the deletion.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    version: syncVersion(),
  },
  (table) => [
    uniqueIndex("transactions_user_client_idx").on(
      table.userId,
      table.clientId,
    ),
    index("transactions_user_date_idx").on(table.userId, table.transactionDate),
    index("transactions_user_category_idx").on(table.userId, table.categoryId),
    index("transactions_user_version_idx").on(table.userId, table.version),
  ],
);
