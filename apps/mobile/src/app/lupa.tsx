import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { EmailField, FormError, PasswordField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { AuthScreen } from "@/features/account/components/auth-screen";
import { CodeField } from "@/features/account/components/code-field";
import {
  authError,
  CODE_LENGTH,
  EMAIL_ERROR,
  isEmail,
  MIN_PASSWORD,
  PASSWORD_ERROR,
} from "@/features/account/messages";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type Step = "email" | "code" | "password" | "done";
const STEPS: Step[] = ["email", "code", "password"];

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(false);
  const address = email.trim();

  async function run(
    valid: boolean,
    call: Parameters<typeof authError>[0],
    next?: Step,
  ) {
    if (pending) return;
    setFailure("");
    setShowErrors(!valid);
    if (!valid) return;
    setPending(true);
    const error = await authError(call);
    setPending(false);
    if (error) setFailure(error);
    else if (next) setStep(next);
  }

  // The answer is the same whether or not the address has an account.
  const sendCode = () =>
    authClient.emailOtp.requestPasswordReset({ email: address });

  const copy = {
    email: {
      title: "Lupa kata sandi",
      description: "Isi email akunmu, nanti dikirimi kode 6 angka.",
    },
    code: {
      title: "Cek emailmu",
      description: `Kalau ${address} punya akun, kodenya sudah dikirim. Belum ada? Cek folder spam.`,
    },
    password: {
      title: "Kata sandi baru",
      description: "Bikin yang gampang kamu ingat, tapi susah ditebak orang.",
    },
    done: {
      title: "Kata sandi diganti",
      description: "Masuk pakai kata sandi yang baru. Catatanmu tetap utuh.",
    },
  }[step];
  const reached = step === "done" ? STEPS.length : STEPS.indexOf(step) + 1;

  return (
    <AuthScreen
      {...copy}
      leave={step === "done" ? null : "Kembali"}
      above={
        <View
          role="img"
          aria-label={`Langkah ${reached} dari ${STEPS.length}`}
          className="mb-2 flex-row gap-1"
        >
          {STEPS.map((item, index) => (
            <View
              key={item}
              className={cn(
                "h-2 flex-1 rounded-full bg-border",
                index < reached && "bg-primary",
              )}
            />
          ))}
        </View>
      }
    >
      {failure ? <FormError>{failure}</FormError> : null}
      {step === "email" ? (
        <>
          <EmailField
            testID="email"
            value={email}
            onChangeText={setEmail}
            editable={!pending}
            error={showErrors ? EMAIL_ERROR : ""}
          />
          <Button
            size="lg"
            testID="kirim-kode"
            disabled={pending}
            onPress={() => run(isEmail(email), sendCode, "code")}
          >
            <Text>{pending ? "Mengirim" : "Kirim kode"}</Text>
          </Button>
        </>
      ) : null}
      {step === "code" ? (
        <>
          <CodeField
            value={code}
            onChange={setCode}
            error={showErrors ? "Kodenya 6 angka" : ""}
            onResend={() => run(true, sendCode)}
          />
          <Button
            size="lg"
            testID="cek-kode"
            disabled={pending}
            onPress={() =>
              run(
                code.length === CODE_LENGTH,
                () =>
                  authClient.emailOtp.checkVerificationOtp({
                    email: address,
                    otp: code,
                    type: "forget-password",
                  }),
                "password",
              )
            }
          >
            <Text>{pending ? "Mengecek" : "Lanjut"}</Text>
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onPress={() => {
              setCode("");
              setFailure("");
              setShowErrors(false);
              setStep("email");
            }}
          >
            <Text>Ganti email</Text>
          </Button>
        </>
      ) : null}
      {step === "password" ? (
        <>
          <PasswordField
            isNew
            label="Kata sandi baru"
            hint="Minimal 8 karakter"
            testID="kata-sandi"
            value={password}
            onChangeText={setPassword}
            editable={!pending}
            error={showErrors ? PASSWORD_ERROR : ""}
          />
          <Button
            size="lg"
            testID="simpan-kata-sandi"
            disabled={pending}
            onPress={() =>
              run(
                password.length >= MIN_PASSWORD,
                () =>
                  authClient.emailOtp.resetPassword({
                    email: address,
                    otp: code,
                    password,
                  }),
                "done",
              )
            }
          >
            <Text>{pending ? "Menyimpan" : "Simpan kata sandi"}</Text>
          </Button>
        </>
      ) : null}
      {step === "done" ? (
        <Button
          size="lg"
          testID="ke-masuk"
          onPress={() =>
            router.dismissTo({ pathname: "/masuk", params: { email: address } })
          }
        >
          <Text>Masuk sekarang</Text>
        </Button>
      ) : null}
    </AuthScreen>
  );
}
