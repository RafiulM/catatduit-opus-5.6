import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Link, Redirect } from "expo-router";
import {
  EmailField,
  FormError,
  FormField,
  PasswordField,
} from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { AuthScreen } from "@/features/account/components/auth-screen";
import {
  EntriesPanel,
  FirstSync,
} from "@/features/account/components/first-sync";
import {
  authError,
  EMAIL_ERROR,
  isEmail,
  MIN_PASSWORD,
  PASSWORD_ERROR,
} from "@/features/account/messages";
import {
  useAccount,
  usePendingCount,
  useSyncState,
  useTransactions,
} from "@/features/ledger/hooks";
import { authClient } from "@/lib/auth-client";

export default function SignUpScreen() {
  const signedIn = Boolean(useAccount());
  const { status } = useSyncState();
  const count = useTransactions().length;
  const pending = usePendingCount();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState("");
  // Rows on the phone when the form was sent; null while it is being filled in.
  const [toSend, setToSend] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const errors = {
    name: name.trim() ? "" : "Isi namamu dulu",
    email: isEmail(email) ? "" : EMAIL_ERROR,
    password: password.length >= MIN_PASSWORD ? "" : PASSWORD_ERROR,
  };

  async function submit() {
    if (submitting) return;
    setShowErrors(true);
    setFailure("");
    if (errors.name || errors.email || errors.password) return;
    setSubmitting(true);
    const waiting = pending;
    const error = await authError(() =>
      authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    );
    if (error) {
      setFailure(error);
      setSubmitting(false);
      return;
    }
    setToSend(waiting);
  }

  if (toSend !== null)
    return <FirstSync toSend={toSend} doneTitle="Catatanmu aman" />;
  if (signedIn && status !== "signed-out" && !submitting)
    return <Redirect href="/" />;

  return (
    <AuthScreen
      title="Bikin akun"
      description="Ganti ponsel pun catatanmu tetap ada."
    >
      {count ? (
        <EntriesPanel text={`${count} catatan di ponsel ini ikut tersimpan`} />
      ) : null}
      {failure ? <FormError>{failure}</FormError> : null}
      <FormField
        label="Nama"
        testID="nama"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
        maxLength={60}
        editable={!submitting}
        error={showErrors ? errors.name : ""}
      />
      <EmailField
        testID="email"
        value={email}
        onChangeText={setEmail}
        editable={!submitting}
        error={showErrors ? errors.email : ""}
      />
      <PasswordField
        isNew
        label="Kata sandi"
        hint="Minimal 8 karakter"
        testID="kata-sandi"
        value={password}
        onChangeText={setPassword}
        editable={!submitting}
        error={showErrors ? errors.password : ""}
        onSubmitEditing={submit}
      />
      <Button
        size="lg"
        testID="buat-akun"
        disabled={submitting}
        onPress={submit}
      >
        {submitting ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : null}
        <Text>{submitting ? "Membuat akun" : "Buat akun"}</Text>
      </Button>
      <View className="flex-row flex-wrap items-center justify-center">
        <Text className="text-sm">Sudah punya akun?</Text>
        <Link href="/masuk" replace asChild>
          <Button variant="ghost" size="sm" className="px-2">
            <Text className="underline">Masuk</Text>
          </Button>
        </Link>
      </View>
    </AuthScreen>
  );
}
