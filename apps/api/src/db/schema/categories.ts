import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { CategoryColor, CategoryIcon } from "@starter/shared/categories";
import { syncVersion, transactionType } from "./sync-version";
import { user } from "./user";

export const categories = pgTable(
  "categories",
  {
    // Custom categories bring the id the phone gave them, because transactions
    // recorded offline already point at it.
    id: uuid("id").defaultRandom().primaryKey(),
    // NULL marks a built-in category that every account can use.
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: transactionType("type").notNull(),
    icon: text("icon").$type<CategoryIcon>().notNull(),
    color: text("color").$type<CategoryColor>().notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    // Hidden from pickers; past transactions keep it.
    isArchived: boolean("is_archived").default(false).notNull(),
    version: syncVersion(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("categories_user_version_idx").on(table.userId, table.version),
  ],
);
