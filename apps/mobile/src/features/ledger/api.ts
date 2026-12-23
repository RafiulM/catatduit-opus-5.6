import type { SyncPullDto, SyncPushDto } from "@starter/shared/types";
import type { PushChangesInput } from "@starter/shared/validators/sync";
import { apiFetch } from "@/lib/api/client";

export function pushChanges(changes: PushChangesInput) {
  return apiFetch<SyncPushDto>("/api/sync", { method: "POST", body: changes });
}

export function pullChanges(cursor: number) {
  return apiFetch<SyncPullDto>("/api/sync", { query: { cursor } });
}
