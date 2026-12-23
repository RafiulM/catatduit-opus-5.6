import { randomUUID } from "node:crypto";
import { eq, isNull } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES } from "@starter/shared/categories";
import type { SyncPullDto } from "@starter/shared/types";
import type { TransactionChange } from "@starter/shared/validators/sync";
import { createApp } from "../app";
import { db } from "../db";
import { categories, transactions, user } from "../db/schema";
import { agent, originHeader, signUp } from "./helpers";

const app = createApp();
const makan = DEFAULT_CATEGORIES.find((item) => item.name === "Makan")!;
const gaji = DEFAULT_CATEGORIES.find((item) => item.name === "Gaji")!;

type Client = ReturnType<typeof agent>;

function entry(change: Partial<TransactionChange> = {}): TransactionChange {
  return {
    clientId: randomUUID(),
    type: "expense",
    categoryId: makan.id,
    amount: 25_000,
    note: "Nasi padang",
    transactionDate: "2026-12-22",
    createdAt: "2026-12-22T05:35:00.000Z",
    deleted: false,
    ...change,
  };
}

const push = (client: Client, body: object) =>
  client.post("/api/sync").set(originHeader).send(body);

async function pull(client: Client, query = "") {
  const response = await client.get(`/api/sync${query}`);
  expect(response.status).toBe(200);
  return response.body as SyncPullDto;
}

async function account() {
  const client = agent(app);
  const email = await signUp(client);
  return { client, email };
}

describe("Sync API", () => {
  it("answers 401 without a session and 403 without the app's origin", async () => {
    const anonymous = agent(app);
    expect((await anonymous.get("/api/sync")).status).toBe(401);
    expect((await push(anonymous, { transactions: [entry()] })).status).toBe(
      401,
    );

    const { client } = await account();
    const response = await client
      .post("/api/sync")
      .send({ transactions: [entry()] });
    expect(response.status).toBe(403);
    expect((await pull(client)).data.transactions).toEqual([]);
  });

  it("seeds the built-in categories the app ships with", async () => {
    const rows = await db
      .select()
      .from(categories)
      .where(isNull(categories.userId));
    const shape = (item: {
      id: string;
      name: string;
      type: string;
      icon: string;
      color: string;
    }) => [item.id, item.name, item.type, item.icon, item.color].join("|");
    expect(rows.map(shape).sort()).toEqual(
      DEFAULT_CATEGORIES.map(shape).sort(),
    );
  });

  it("stores a transaction once however often it is sent", async () => {
    const { client } = await account();
    const change = entry();
    expect((await push(client, { transactions: [change] })).body).toEqual({
      data: { applied: 1 },
    });
    await push(client, { transactions: [change] });

    const { data, meta } = await pull(client);
    expect(data.transactions).toEqual([change]);
    expect(meta.hasMore).toBe(false);
  });

  it("sends later edits and deletions after the cursor", async () => {
    const { client } = await account();
    const [kept, removed] = [entry(), entry({ note: "Kopi" })];
    await push(client, { transactions: [kept, removed] });
    const first = await pull(client);
    expect(first.data.transactions).toHaveLength(2);

    expect(
      (await pull(client, `?cursor=${first.meta.cursor}`)).data.transactions,
    ).toEqual([]);

    const edited = { ...kept, amount: 40_000, note: "" };
    await push(client, {
      transactions: [edited, { ...removed, deleted: true }],
    });
    const second = await pull(client, `?cursor=${first.meta.cursor}`);
    expect(second.data.transactions).toEqual([
      edited,
      { ...removed, deleted: true },
    ]);
    expect(second.meta.cursor).toBeGreaterThan(first.meta.cursor);
  });

  it("accepts a new category together with a transaction that uses it", async () => {
    const { client } = await account();
    const category = {
      id: randomUUID(),
      name: "Kucing",
      type: "expense",
      icon: "paw-print",
      color: "#A9EBA9",
      isArchived: false,
    };
    const change = entry({ categoryId: category.id });
    const saved = await push(client, {
      categories: [category],
      transactions: [change],
      budgets: [{ period: "monthly", amount: 5_000_000, isActive: true }],
    });
    expect(saved.status).toBe(200);

    await push(client, { categories: [{ ...category, isArchived: true }] });
    const { data } = await pull(client);
    expect(data.categories).toEqual([{ ...category, isArchived: true }]);
    expect(data.transactions).toEqual([change]);
    expect(data.budgets).toEqual([
      { period: "monthly", amount: 5_000_000, isActive: true },
    ]);
  });

  it("pages through a long history without gaps or repeats", async () => {
    const { client } = await account();
    const changes = Array.from({ length: 7 }, (_, index) =>
      entry({ amount: index + 1 }),
    );
    await push(client, { transactions: changes });

    const seen: number[] = [];
    let cursor = 0;
    let more = true;
    while (more) {
      const page = await pull(client, `?cursor=${cursor}&limit=3`);
      expect(page.data.transactions.length).toBeLessThanOrEqual(3);
      seen.push(...page.data.transactions.map((item) => item.amount));
      cursor = page.meta.cursor;
      more = page.meta.hasMore;
    }
    expect(seen.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps accounts apart", async () => {
    const owner = await account();
    const other = await account();
    const category = {
      id: randomUUID(),
      name: "Rahasia",
      type: "expense",
      icon: "gift",
      color: "#FAB8FF",
      isArchived: false,
    };
    const mine = entry({ categoryId: category.id });
    await push(owner.client, { categories: [category], transactions: [mine] });

    expect((await pull(other.client)).data).toEqual({
      categories: [],
      transactions: [],
      budgets: [],
    });
    // Neither using nor renaming another account's category works, and nothing
    // from the refused push is stored.
    for (const body of [
      { transactions: [entry(), entry({ categoryId: category.id })] },
      { categories: [{ ...category, name: "Diambil" }] },
      { categories: [{ ...category, id: makan.id }] },
    ]) {
      const response = await push(other.client, body);
      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe("UNKNOWN_CATEGORY");
    }
    expect((await pull(other.client)).data.transactions).toEqual([]);

    // The same clientId from another phone is another account's own row.
    await push(other.client, {
      transactions: [entry({ clientId: mine.clientId, amount: 1 })],
    });
    expect((await pull(owner.client)).data.transactions).toEqual([mine]);
    expect((await pull(owner.client)).data.categories[0].name).toBe("Rahasia");
  });

  it("rejects invalid changes", async () => {
    const { client } = await account();
    const duplicate = entry();
    for (const body of [
      {},
      { transactions: [entry({ amount: 0 })] },
      { transactions: [entry({ amount: 10.5 })] },
      { transactions: [entry({ transactionDate: "22-12-2026" })] },
      { transactions: [entry({ note: "a".repeat(61) })] },
      { transactions: [{ ...entry(), userId: "someone" }] },
      { transactions: [duplicate, duplicate] },
      // An expense cannot use an income category.
      { transactions: [entry({ categoryId: gaji.id })] },
      { budgets: [{ period: "daily", amount: 0, isActive: true }] },
    ]) {
      const response = await push(client, body);
      expect(response.status, JSON.stringify(body)).toBe(422);
    }
    expect((await client.get("/api/sync?cursor=-1")).status).toBe(422);
  });

  it("removes an account's data with the account", async () => {
    const { client, email } = await account();
    const category = {
      id: randomUUID(),
      name: "Hewan",
      type: "expense",
      icon: "paw-print",
      color: "#A9EBA9",
      isArchived: false,
    };
    const change = entry({ categoryId: category.id });
    await push(client, { categories: [category], transactions: [change] });
    await db.delete(user).where(eq(user.email, email));
    expect(
      await db
        .select()
        .from(transactions)
        .where(eq(transactions.clientId, change.clientId)),
    ).toEqual([]);
  });
});
