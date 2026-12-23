import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app";
import { testOutbox } from "../lib/mailer";
import { agent, originHeader, signUp } from "./helpers";

const app = createApp();
const OLD_PASSWORD = "Test-password-123!";
const NEW_PASSWORD = "Kata-sandi-baru-456!";

type Client = ReturnType<typeof agent>;

const post = (client: Client, path: string, body: object) =>
  client.post(`/api/auth${path}`).set(originHeader).send(body);

const signIn = (email: string, password: string) =>
  post(agent(app), "/sign-in/email", { email, password });

async function codeFor(email: string) {
  await vi.waitFor(() =>
    expect(testOutbox.some((mail) => mail.to === email)).toBe(true),
  );
  return testOutbox.findLast((mail) => mail.to === email)!.code;
}

beforeEach(() => {
  testOutbox.length = 0;
});

describe("Codes by email", () => {
  it("resets a forgotten password and signs other phones out", async () => {
    const phone = agent(app);
    const email = await signUp(phone);

    const visitor = agent(app);
    await post(visitor, "/email-otp/request-password-reset", { email });
    const code = await codeFor(email);
    expect(code).toMatch(/^\d{6}$/);

    const wrong = code === "000000" ? "111111" : "000000";
    expect(
      (
        await post(visitor, "/email-otp/check-verification-otp", {
          email,
          otp: wrong,
          type: "forget-password",
        })
      ).status,
    ).toBe(400);

    const reset = { email, otp: code, password: NEW_PASSWORD };
    expect(
      (await post(visitor, "/email-otp/reset-password", reset)).status,
    ).toBe(200);
    // A code works once.
    expect(
      (await post(visitor, "/email-otp/reset-password", reset)).status,
    ).toBe(400);

    expect((await signIn(email, OLD_PASSWORD)).status).toBe(401);
    expect((await signIn(email, NEW_PASSWORD)).status).toBe(200);
    expect((await phone.get("/api/sync")).status).toBe(401);
  });

  it("answers the same for an address without an account", async () => {
    const email = `nobody-${randomUUID()}@example.com`;
    const response = await post(
      agent(app),
      "/email-otp/request-password-reset",
      {
        email,
      },
    );
    expect(response.status).toBe(200);
    expect(testOutbox).toEqual([]);
  });

  it("never sends sign-in codes", async () => {
    const email = await signUp(agent(app));
    await post(agent(app), "/email-otp/send-verification-otp", {
      email,
      type: "sign-in",
    });
    expect(testOutbox).toEqual([]);
  });

  it("changes the email only with the code sent to the new address", async () => {
    const client = agent(app);
    const email = await signUp(client);
    const newEmail = `baru-${randomUUID()}@example.com`;
    expect(
      (await post(client, "/email-otp/request-email-change", { newEmail }))
        .status,
    ).toBe(200);
    const otp = await codeFor(newEmail);

    expect(
      (
        await post(client, "/email-otp/change-email", {
          newEmail,
          otp: otp === "000000" ? "111111" : "000000",
        })
      ).status,
    ).toBe(400);
    expect((await signIn(newEmail, OLD_PASSWORD)).status).toBe(401);

    expect(
      (await post(client, "/email-otp/change-email", { newEmail, otp })).status,
    ).toBe(200);
    expect((await signIn(newEmail, OLD_PASSWORD)).status).toBe(200);
    expect((await signIn(email, OLD_PASSWORD)).status).toBe(401);
  });
});
