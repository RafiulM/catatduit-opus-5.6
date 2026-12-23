import { z } from "zod";

export const isEmail = (value: string) =>
  z.email().safeParse(value.trim()).success;

export const EMAIL_ERROR = "Email belum lengkap, contoh: nama@email.com";
export const PASSWORD_ERROR = "Kata sandi minimal 8 karakter";
export const MIN_PASSWORD = 8;
export const CODE_LENGTH = 6;

const OFFLINE = "Server nggak bisa dihubungi. Cek koneksimu, lalu coba lagi.";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD:
    "Email atau kata sandinya nggak cocok. Cek lagi, atau reset kata sandimu.",
  USER_ALREADY_EXISTS: "Email ini sudah punya akun. Coba masuk.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Email ini sudah punya akun. Coba masuk.",
  EMAIL_ALREADY_IN_USE: "Email ini sudah dipakai akun lain.",
  INVALID_OTP: "Kodenya nggak cocok. Cek lagi emailmu.",
  OTP_EXPIRED: "Kodenya sudah kedaluwarsa. Minta kode baru.",
  TOO_MANY_ATTEMPTS: "Terlalu banyak percobaan. Minta kode baru.",
  PASSWORD_TOO_SHORT: PASSWORD_ERROR,
};

type AuthResult = {
  error: { code?: string; status?: number } | null;
};

// Runs a Better Auth call and answers readable text, or "" when it worked.
export async function authError(call: () => Promise<AuthResult>) {
  try {
    const { error } = await call();
    if (!error) return "";
    if (error.status === 429)
      return "Terlalu sering mencoba. Tunggu sebentar, lalu ulangi.";
    if (!error.status) return OFFLINE;
    return (
      MESSAGES[error.code ?? ""] ?? "Ada yang salah di server. Coba lagi nanti."
    );
  } catch {
    return OFFLINE;
  }
}
