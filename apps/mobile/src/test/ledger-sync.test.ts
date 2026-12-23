import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { DEFAULT_CATEGORIES } from "@starter/shared/categories";
import {
  pushChangesSchema,
  type PushChangesInput,
  type TransactionChange,
} from "@starter/shared/validators/sync";
import type { SyncPullDto } from "@starter/shared/types";
import { pullChanges, pushChanges } from "@/features/ledger/api";
import {
  addCategory,
  addTransaction,
  clearLedger,
  deleteTransaction,
  linkAccount,
  restoreTransaction,
  saveBudget,
  updateTransaction,
  useLedger,
} from "@/features/ledger/store";
import { syncNow } from "@/features/ledger/sync";
import { ApiError } from "@/lib/api/client";

jest.mock("expo-crypto", () => ({
  randomUUID: () =>
    jest
      .requireActual<typeof import("node:crypto")>("node:crypto")
      .randomUUID(),
}));
jest.mock("expo-network", () => ({ addNetworkStateListener: jest.fn() }));
jest.mock("@/lib/auth-client", () => ({
  authClient: { useSession: jest.fn(), getCookie: jest.fn() },
  refreshSession: jest.fn(),
}));
jest.mock("@/features/ledger/api", () => ({
  pushChanges: jest.fn(),
  pullChanges: jest.fn(),
}));

// SQLite as a map: what a restart of the app would find on the phone.
const mockDisk = new Map<string, string>();
jest.mock("expo-sqlite", () => ({
  openDatabaseSync: () => ({
    execSync: () => {},
    withTransactionSync: (task: () => void) => task(),
    getAllSync: () => [],
    getFirstSync: () => null,
    runSync: (sql: string, params: string[] = []) => {
      if (sql.startsWith("INSERT"))
        mockDisk.set(params.slice(0, -1).join("/") || "meta", params.at(-1)!);
      else if (params.length) mockDisk.delete(params.join("/"));
      else mockDisk.clear();
    },
  }),
}));

const push = jest.mocked(pushChanges);
const pull = jest.mocked(pullChanges);
const ACCOUNT = { id: "user-1", name: "Sari", email: "sari@example.com" };
const makan = DEFAULT_CATEGORIES[0].id;

const state = () => useLedger.getState();
const pendingCount = () =>
  state().transactions.filter((item) => item.pending).length;
const record = (amount = 25_000) =>
  addTransaction({
    type: "expense",
    categoryId: makan,
    amount,
    note: "",
    transactionDate: "2026-12-22",
  });

const page = (
  data: Partial<SyncPullDto["data"]> = {},
  cursor = 1,
  hasMore = false,
): SyncPullDto => ({
  data: { categories: [], transactions: [], budgets: [], ...data },
  meta: { cursor, hasMore },
});

function remote(change: Partial<TransactionChange> = {}): TransactionChange {
  return {
    clientId: "11111111-1111-4111-8111-111111111111",
    type: "expense",
    categoryId: makan,
    amount: 40_000,
    note: "Dari ponsel lain",
    transactionDate: "2026-12-21",
    createdAt: "2026-12-21T05:00:00.000Z",
    deleted: false,
    ...change,
  };
}

beforeEach(() => {
  clearLedger();
  push.mockReset().mockResolvedValue({ data: { applied: 1 } });
  pull.mockReset().mockResolvedValue(page());
});

describe("without an account", () => {
  it("keeps entries on the phone and talks to no server", async () => {
    const saved = record();
    await syncNow();
    expect(push).not.toHaveBeenCalled();
    expect(mockDisk.get(`transaction/${saved.clientId}`)).toContain("25000");
  });

  it("forgets a deleted entry completely", () => {
    const saved = record();
    deleteTransaction(saved);
    expect(state().transactions).toEqual([]);
    expect(mockDisk.has(`transaction/${saved.clientId}`)).toBe(false);
  });
});

describe("with an account", () => {
  it("sends what was recorded before signing up, in the API's shape", async () => {
    record();
    addCategory({
      name: " Kucing ",
      type: "expense",
      icon: "paw-print",
      color: "#A9EBA9",
    });
    saveBudget("monthly", { amount: 5_000_000, isActive: true });
    linkAccount(ACCOUNT);
    await syncNow();

    const [body] = push.mock.calls[0];
    expect(pushChangesSchema.safeParse(body).error).toBeUndefined();
    expect(body.categories[0].name).toBe("Kucing");
    expect(pendingCount()).toBe(0);
    expect(state()).toMatchObject({ status: "idle", cursor: 1 });
  });

  it("splits a long backlog into several requests", async () => {
    for (let index = 0; index < 160; index += 1) record(index + 1);
    linkAccount(ACCOUNT);
    await syncNow();
    expect(push.mock.calls.map(([body]) => body.transactions.length)).toEqual([
      150, 10,
    ]);
    expect(pendingCount()).toBe(0);
  });

  it("keeps entries waiting while offline and sends them later", async () => {
    linkAccount(ACCOUNT);
    record();
    push.mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", ""));
    await syncNow();
    expect(state().status).toBe("offline");
    expect(pendingCount()).toBe(1);

    await syncNow();
    expect(state().status).toBe("idle");
    expect(pendingCount()).toBe(0);
  });

  it("asks to sign in again when the session ended, without losing entries", async () => {
    linkAccount(ACCOUNT);
    record();
    push.mockRejectedValueOnce(new ApiError(401, "UNAUTHORIZED", ""));
    await syncNow();
    expect(state().status).toBe("signed-out");
    expect(pendingCount()).toBe(1);
  });

  it("does not confirm an edit made while the older version was on its way", async () => {
    linkAccount(ACCOUNT);
    const saved = record(10_000);
    const bodies: PushChangesInput[] = [];
    push.mockImplementation(async (body) => {
      bodies.push(body);
      if (bodies.length === 1)
        updateTransaction(state().transactions[0], {
          ...saved,
          amount: 99_000,
        });
      return { data: { applied: 1 } };
    });
    await syncNow();
    expect(bodies.map((body) => body.transactions[0].amount)).toEqual([
      10_000, 99_000,
    ]);
    expect(pendingCount()).toBe(0);
  });

  it("tells the server about deletions, then drops the row", async () => {
    linkAccount(ACCOUNT);
    const saved = record();
    await syncNow();
    deleteTransaction(state().transactions[0]);
    await syncNow();
    expect(push.mock.lastCall?.[0].transactions[0]).toMatchObject({
      clientId: saved.clientId,
      deleted: true,
    });
    expect(state().transactions).toEqual([]);
  });

  it("brings an entry back when a deletion is undone", async () => {
    linkAccount(ACCOUNT);
    record();
    await syncNow();
    const [entry] = state().transactions;
    deleteTransaction(entry);
    restoreTransaction(entry);
    await syncNow();
    expect(push.mock.lastCall?.[0].transactions[0].deleted).toBe(false);
    expect(state().transactions).toHaveLength(1);
  });

  it("adds, updates, and removes what other phones changed, page by page", async () => {
    linkAccount(ACCOUNT);
    const other = remote({ clientId: "22222222-2222-4222-8222-222222222222" });
    pull
      .mockResolvedValueOnce(page({ transactions: [remote()] }, 5, true))
      .mockResolvedValueOnce(page({ transactions: [other] }, 9));
    await syncNow();
    expect(pull.mock.calls).toEqual([[0], [5]]);
    expect(state().transactions).toHaveLength(2);

    pull.mockResolvedValueOnce(
      page(
        {
          transactions: [
            remote({ amount: 1_000 }),
            { ...other, deleted: true },
          ],
        },
        12,
      ),
    );
    await syncNow();
    expect(pull).toHaveBeenLastCalledWith(9);
    expect(state().transactions.map((item) => item.amount)).toEqual([1_000]);
  });

  it("never mixes two accounts on one phone", async () => {
    linkAccount(ACCOUNT);
    record();
    await syncNow();
    linkAccount({ ...ACCOUNT, id: "user-2" });
    expect(state()).toMatchObject({ transactions: [], cursor: 0 });

    // A reply for the first account that arrives after signing out is ignored.
    let answer: (page: SyncPullDto) => void = () => {};
    pull.mockImplementationOnce(
      () => new Promise((resolve) => (answer = resolve)),
    );
    const running = syncNow();
    await new Promise((resolve) => setImmediate(resolve));
    clearLedger();
    answer(page({ transactions: [remote()] }, 7));
    await running;
    expect(state()).toMatchObject({
      account: null,
      transactions: [],
      cursor: 0,
    });
  });
});
