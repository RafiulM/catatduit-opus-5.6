import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Link, Redirect, useLocalSearchParams } from "expo-router";
import { EmailField, FormError, PasswordField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { AuthScreen } from "@/features/account/components/auth-screen";
import { FirstSync } from "@/features/account/components/first-sync";
import { authError, EMAIL_ERROR, isEmail } from "@/features/account/messages";
import {
  useAccount,
  usePendingCount,
  useSyncState,
} from "@/features/ledger/hooks";
import { authClient } from "@/lib/auth-client";

export default function SignInScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const account = useAccount();
  const { status } = useSyncState();
  const pending = usePendingCount();
  const [email, setEmail] = useState(params.email ?? account?.email ?? "");
  const [password, setPassword] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState("");
  const [toSend, setToSend] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    setShowErrors(true);
    setFailure("");
    if (!isEmail(email) || !password) return;
    setSubmitting(true);
    const waiting = pending;
    const error = await authError(() =>
      authClient.signIn.email({ email: email.trim(), password }),
    );
    if (error) {
      setFailure(error);
      setSubmitting(false);
      return;
    }
    setToSend(waiting);
  }

  if (toSend !== null)
    return <FirstSync toSend={toSend} doneTitle="Halo lagi" />;
  if (account && status !== "signed-out" && !submitting)
    return <Redirect href="/" />;

  return (
    <AuthScreen
      title="Masuk"
      description="Semua catatanmu langsung muncul di ponsel ini."
    >
      {failure ? <FormError>{failure}</FormError> : null}
      <EmailField
        testID="email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setFailure("");
        }}
        editable={!submitting}
        error={showErrors && !isEmail(email) ? EMAIL_ERROR : ""}
      />
      <View>
        <PasswordField
          isNew={false}
          label="Kata sandi"
          testID="kata-sandi"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setFailure("");
          }}
          editable={!submitting}
          error={showErrors && !password ? "Isi kata sandinya dulu" : ""}
          onSubmitEditing={submit}
        />
        <Link
          href={{ pathname: "/lupa", params: { email: email.trim() } }}
          asChild
        >
          <Button variant="ghost" size="sm" className="-ml-3 self-start">
            <Text>Lupa kata sandi</Text>
          </Button>
        </Link>
      </View>
      <Button size="lg" testID="masuk" disabled={submitting} onPress={submit}>
        {submitting ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : null}
        <Text>{submitting ? "Mencocokkan" : "Masuk"}</Text>
      </Button>
      <View className="flex-row flex-wrap items-center justify-center">
        <Text className="text-sm">Belum punya akun?</Text>
        <Link href="/daftar" replace asChild>
          <Button variant="ghost" size="sm" className="px-2">
            <Text className="underline">Bikin akun</Text>
          </Button>
        </Link>
      </View>
    </AuthScreen>
  );
}
