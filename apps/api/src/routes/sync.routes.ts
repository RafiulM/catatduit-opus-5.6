import { Router } from "express";
import {
  pullChangesSchema,
  pushChangesSchema,
} from "@starter/shared/validators/sync";
import { getAuth, requireAuth } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import { pullChanges, pushChanges } from "../services/sync.service";

// How a phone keeps its copy of categories, transactions, and budgets in step
// with the account. Both calls are safe to repeat.
export const syncRouter = Router();

syncRouter.use(requireAuth, requireTrustedOrigin);

syncRouter.get("/", async (req, res) => {
  const query = pullChangesSchema.parse(req.query);
  res.json(await pullChanges(getAuth(req).user.id, query));
});

syncRouter.post("/", jsonBody, async (req, res) => {
  const changes = pushChangesSchema.parse(req.body);
  res.json({ data: await pushChanges(getAuth(req).user.id, changes) });
});
