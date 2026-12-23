import { useState } from "react";
import { EmailField, FormError, FormField } from "@/components/form-field";
import { Sheet, SheetHeader } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { Account } from "@/features/ledger/types";
import { authClient, refreshSession } from "@/lib/auth-client";
import { authError, CODE_LENGTH, EMAIL_ERROR, isEmail } from "../messages";
import { CodeField } from "./code-field";

// Name and email. A new email counts only after the code sent to it: a typo
// would otherwise lock the owner out of password resets.
export function ProfileSheet({
  account,
  onClose,
  onSaved,
}: {
  account: Account;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [code, setCode] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(false);
  const newEmail = email.trim().toLowerCase();

  async function attempt(call: Parameters<typeof authError>[0]) {
    setPending(true);
    setFailure("");
    const error = await authError(call);
    setPending(false);
    setFailure(error);
    return !error;
  }

  const requestCode = () =>
    attempt(() => authClient.emailOtp.requestEmailChange({ newEmail }));

  async function save() {
    if (pending) return;
    setShowErrors(true);
    if (!name.trim() || !isEmail(email)) return;
    if (
      name.trim() !== account.name &&
      !(await attempt(() => authClient.updateUser({ name: name.trim() })))
    )
      return;
    if (newEmail === account.email) {
      refreshSession();
      onSaved();
      return;
    }
    if (await requestCode()) {
      setShowErrors(false);
      setConfirming(true);
    }
  }

  async function confirm() {
    if (pending) return;
    setShowErrors(true);
    if (code.length !== CODE_LENGTH) return;
    if (
      await attempt(() =>
        authClient.emailOtp.changeEmail({ newEmail, otp: code }),
      )
    ) {
      refreshSession();
      onSaved();
    }
  }

  return (
    <Sheet open onClose={onClose} label="Ubah profil">
      <SheetHeader
        title={confirming ? "Pastikan email barumu" : "Ubah profil"}
        onAction={onClose}
      />
      {failure ? <FormError>{failure}</FormError> : null}
      {confirming ? (
        <>
          <Text className="text-muted-foreground">
            Isi kode yang dikirim ke {newEmail}.
          </Text>
          <CodeField
            value={code}
            onChange={setCode}
            error={
              showErrors && code.length !== CODE_LENGTH ? "Kodenya 6 angka" : ""
            }
            onResend={() => void requestCode()}
          />
          <Button
            size="lg"
            testID="simpan-email"
            disabled={pending}
            onPress={confirm}
          >
            <Text>{pending ? "Menyimpan" : "Ganti email"}</Text>
          </Button>
        </>
      ) : (
        <>
          <FormField
            label="Nama"
            testID="profil-nama"
            autoComplete="name"
            maxLength={60}
            value={name}
            onChangeText={setName}
            editable={!pending}
            error={showErrors && !name.trim() ? "Isi namanya dulu" : ""}
          />
          <EmailField
            testID="profil-email"
            value={email}
            onChangeText={setEmail}
            editable={!pending}
            hint="Kalau diganti, kami kirim kode ke email yang baru."
            error={showErrors && !isEmail(email) ? EMAIL_ERROR : ""}
          />
          <Button
            size="lg"
            testID="simpan-profil"
            disabled={pending}
            onPress={save}
          >
            <Text>{pending ? "Menyimpan" : "Simpan profil"}</Text>
          </Button>
        </>
      )}
    </Sheet>
  );
}
