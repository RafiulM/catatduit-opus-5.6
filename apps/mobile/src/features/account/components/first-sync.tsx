import { View } from "react-native";
import { useRouter } from "expo-router";
import { Strand } from "@/components/strand";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import {
  useAccount,
  useCategories,
  usePendingCount,
  useSyncState,
  useTransactions,
} from "@/features/ledger/hooks";
import { spendingByCategory } from "@/features/ledger/selectors";
import { AuthScreen } from "./auth-screen";

// The colored bar on the sign-up screen: the entries that will be saved.
export function EntriesPanel({
  text,
  progress = 1,
}: {
  text: string;
  progress?: number;
}) {
  const transactions = useTransactions();
  const categories = useCategories();
  const parts = spendingByCategory(transactions, categories);
  const total = parts.reduce((sum, item) => sum + item.value, 0);
  return (
    <View className="gap-3 rounded-panel bg-secondary p-4">
      <Text role="status" className="font-body-semibold text-sm">
        {text}
      </Text>
      {parts.length ? (
        <Strand
          label={text}
          parts={parts.map((item) => ({
            ...item,
            value: item.value * progress,
          }))}
          rest={total * (1 - progress)}
        />
      ) : null}
    </View>
  );
}

// What follows a successful sign-up or sign-in: the real first sync, which
// features/ledger/sync.ts starts as soon as the session appears.
export function FirstSync({
  toSend,
  doneTitle,
}: {
  // Rows that were waiting when the form was submitted.
  toSend: number;
  doneTitle: string;
}) {
  const router = useRouter();
  const account = useAccount();
  const count = useTransactions().length;
  const pending = usePendingCount();
  const { status, lastSyncedAt } = useSyncState();

  const stuck =
    Boolean(account) && (status === "offline" || status === "error");
  const done =
    Boolean(account) && status === "idle" && pending === 0 && lastSyncedAt;
  const total = Math.max(toSend, pending);
  const sent = total - pending;

  const title = done
    ? doneTitle
    : stuck
      ? "Akunmu sudah siap"
      : toSend
        ? "Mengunggah catatanmu"
        : "Mengambil catatanmu";
  const description = done
    ? `Tersimpan di akun ${account?.email}. Di ponsel lain, tinggal masuk pakai email ini.`
    : stuck
      ? "Catatanmu masih aman di ponsel ini, dan dikirim sendiri begitu server bisa dihubungi."
      : "Sebentar, jangan tutup aplikasinya.";

  return (
    <AuthScreen title={title} description={description} leave={null}>
      <EntriesPanel
        text={
          done
            ? count
              ? `${count} catatan tersimpan di server`
              : "Belum ada catatan. Yuk mulai."
            : stuck
              ? `${pending} menunggu terkirim`
              : total
                ? `${sent} dari ${total} terkirim`
                : `${count} catatan`
        }
        progress={done || !total ? 1 : sent / total}
      />
      {done || stuck ? (
        <Button
          size="lg"
          testID="lanjut-mencatat"
          onPress={() => router.dismissTo("/")}
        >
          <Text>{count ? "Lanjut mencatat" : "Mulai mencatat"}</Text>
        </Button>
      ) : null}
    </AuthScreen>
  );
}
