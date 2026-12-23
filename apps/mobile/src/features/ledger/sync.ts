import { useEffect } from "react";
import * as Network from "expo-network";
import { AppState } from "react-native";
import { ApiError } from "@/lib/api/client";
import { authClient, refreshSession } from "@/lib/auth-client";
import { pullChanges, pushChanges } from "./api";
import {
  applyPull,
  linkAccount,
  markPushed,
  markSynced,
  nextPushBatch,
  onLocalChange,
  setSyncStatus,
  useLedger,
} from "./store";

const RETRY_MS = 30_000;
// Typing several entries in a row becomes one request.
const DEBOUNCE_MS = 500;

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;

// Sends pending rows, then reads what the account's other phones changed. Safe to
// call at any time: calls that arrive during a run are answered by one more run.
export function syncNow(): Promise<void> {
  clearTimeout(timer);
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await run();
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

function syncLater(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

async function run() {
  const accountId = useLedger.getState().account?.id;
  if (!accountId) return;
  // Signing out or switching accounts while a request is on its way must not
  // write this account's data into the next one.
  const sameAccount = () => useLedger.getState().account?.id === accountId;

  setSyncStatus("syncing");
  try {
    for (let batch = nextPushBatch(); batch !== null; batch = nextPushBatch()) {
      await pushChanges(batch.changes);
      if (!sameAccount()) return;
      markPushed(batch);
    }
    let hasMore = true;
    while (hasMore) {
      const page = await pullChanges(useLedger.getState().cursor);
      if (!sameAccount()) return;
      applyPull(page);
      hasMore = page.meta.hasMore;
    }
    markSynced();
    setSyncStatus("idle");
  } catch (error) {
    if (!sameAccount()) return;
    if (error instanceof ApiError && error.status === 401) {
      // The session ended elsewhere. Entries stay on the phone until the user
      // signs in again.
      setSyncStatus("signed-out");
      refreshSession();
      return;
    }
    setSyncStatus(
      error instanceof ApiError && error.status === 0 ? "offline" : "error",
    );
    syncLater(RETRY_MS);
  }
}

// Mounted once, in the root layout. Connects the session to the phone's data and
// syncs after changes, on reconnect, and when the app comes back.
export function useSyncEngine() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const { id, name, email } = user ?? {};

  useEffect(() => {
    if (!id || name === undefined || !email) return;
    linkAccount({ id, name, email });
    void syncNow();
  }, [id, name, email]);

  useEffect(() => {
    const unsubscribe = onLocalChange(() => {
      if (useLedger.getState().account) syncLater(DEBOUNCE_MS);
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncNow();
    });
    const network = Network.addNetworkStateListener((state) => {
      if (state.isConnected) void syncNow();
    });
    return () => {
      unsubscribe();
      appState.remove();
      network.remove();
      clearTimeout(timer);
    };
  }, []);
}
