import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, emailOTP } from "better-auth/plugins";
import {
  ac,
  ADMIN_ROLES,
  DEFAULT_ROLE,
  roles,
} from "@starter/shared/permissions";
import { siteConfig } from "@starter/shared/site";
import { env } from "../config/env";
import { db } from "../db";
import * as schema from "../db/schema";
import { logger } from "./logger";
import { sendCodeMail } from "./mailer";

const authLog = logger.child({ module: "better-auth" });

// Set by app.ts from Express's req.ip on every request (see TRUST_PROXY).
export const CLIENT_IP_HEADER = "x-starter-client-ip";

export const auth = betterAuth({
  appName: siteConfig.name,
  // The API's public origin. Better Auth serves /api/auth/* from here.
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // The mobile app's scheme (plus Expo Go in development and any browser
  // origins). Better Auth rejects cookie-carrying mutations from anything else.
  trustedOrigins: env.trustedOrigins,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // The app works before an address is confirmed. A password reset or an email
    // change proves the address with a code (emailOTP below).
    requireEmailVerification: false,
    // Someone who had the old password is signed out everywhere.
    revokeSessionsOnPasswordReset: true,
  },
  rateLimit: {
    // Better Auth only turns its limiter on by itself when NODE_ENV is
    // production, so a server started without it would accept unlimited
    // sign-in attempts. Keep it on everywhere except the API tests.
    enabled: !env.isTest,
  },
  advanced: {
    // The mobile app's expoClient must use the same cookiePrefix, or it will
    // not store the session cookie.
    cookiePrefix: siteConfig.id,
    // Rate limits and session IPs use the address Express resolved, never a
    // client-supplied X-Forwarded-For.
    ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
  },
  logger: {
    level: env.isProduction ? "warn" : "info",
    log: (level, message, ...args) => {
      const [first] = args;
      const fields = first instanceof Error ? { err: first } : { args };
      if (level === "error") authLog.error(fields, message);
      else if (level === "warn") authLog.warn(fields, message);
      else if (level === "debug") authLog.debug(fields, message);
      else authLog.info(fields, message);
    },
  },
  plugins: [
    // Native requests carry no Origin header. The Expo client sends
    // expo-origin instead, which this plugin promotes to Origin so the checks
    // above apply; it also delivers cookies through deep-link redirects.
    expo(),
    // Six-digit codes for "lupa kata sandi" and for changing the email address.
    // The plugin can also sign people in by code; this app does not offer that,
    // so no code is ever sent for it and codes never create accounts.
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      allowedAttempts: 5,
      storeOTP: "hashed",
      disableSignUp: true,
      changeEmail: { enabled: true },
      // Not awaited: the response time must not reveal whether the address has
      // an account. sendCodeMail logs its own failures.
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type === "forget-password" || type === "change-email")
          void sendCodeMail({ to: email, code: otp, purpose: type });
      },
    }),
    // Roles come from the access control in @starter/shared/permissions. New
    // accounts get DEFAULT_ROLE; `role` is not accepted from signup input, so
    // nobody can grant themselves one. Use pnpm role:set to promote an account.
    admin({
      ac,
      roles,
      defaultRole: DEFAULT_ROLE,
      adminRoles: ADMIN_ROLES,
    }),
  ],
});

export type AuthSession = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;
