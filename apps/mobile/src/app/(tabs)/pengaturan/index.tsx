import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { Link, type Href } from "expo-router";
import {
  Check,
  ChevronRight,
  CloudCheck,
  CloudOff,
  Download,
  Gauge,
  LogOut,
  Shapes,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/screen-header";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ProfileSheet } from "@/features/account/components/profile-sheet";
import {
  useAccount,
  useBudgets,
  useCategories,
  usePendingCount,
  useSyncState,
  useTransactions,
} from "@/features/ledger/hooks";
import { clearExports } from "@/features/ledger/export-file";
import { clearLedger } from "@/features/ledger/store";
import { syncNow } from "@/features/ledger/sync";
import type { Account } from "@/features/ledger/types";
import { authClient } from "@/lib/auth-client";
import { formatDay, formatTime, toDateKey } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const budgets = useBudgets();
  const categories = useCategories();
  const [sheet, setSheet] = useState<"profile" | "sign-out" | null>(null);
  const [saved, setSaved] = useState(false);

  const limits = [
    budgets.daily.isActive && `${formatRupiah(budgets.daily.amount)} per hari`,
    budgets.monthly.isActive &&
      `${formatRupiah(budgets.monthly.amount)} per bulan`,
  ].filter(Boolean);
  const usable = categories.filter((item) => !item.isArchived);
  const own = usable.filter((item) => !item.isDefault).length;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <ScreenHeader title="Pengaturan" />
        {account ? (
          <AccountPanel
            account={account}
            onEdit={() => {
              setSaved(false);
              setSheet("profile");
            }}
          />
        ) : (
          <GuestPanel />
        )}
        {saved ? (
          <View role="status" className="mt-3 flex-row items-center gap-2">
            <Icon as={Check} size={16} className="text-primary" />
            <Text className="font-body-medium text-sm text-primary">
              Profil disimpan
            </Text>
          </View>
        ) : null}

        <View className="mt-4 border-b border-line">
          <SettingLink
            href="/pengaturan/batas"
            testID="buka-batas"
            icon={Gauge}
            label="Batas pengeluaran"
            value={limits.length ? limits.join(", ") : "Belum diatur"}
          />
          <SettingLink
            href="/pengaturan/kategori"
            testID="buka-kategori"
            icon={Shapes}
            label="Kategori"
            value={`${usable.length} kategori${own ? `, ${own} buatanmu` : ""}`}
          />
          <SettingLink
            href="/pengaturan/ekspor"
            testID="buka-ekspor"
            icon={Download}
            label="Ekspor data"
            value="File CSV, bisa dibuka di Excel"
          />
        </View>

        {account ? (
          <Button
            variant="destructive-ghost"
            className="-ml-3 mt-4 self-start"
            testID="keluar"
            onPress={() => setSheet("sign-out")}
          >
            <Icon as={LogOut} size={18} />
            <Text className="text-base">Keluar dari akun</Text>
          </Button>
        ) : null}
      </ScrollView>

      {account && sheet === "profile" ? (
        <ProfileSheet
          account={account}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            setSaved(true);
          }}
        />
      ) : null}
      {account && sheet === "sign-out" ? (
        <SignOutSheet onClose={() => setSheet(null)} />
      ) : null}
    </View>
  );
}

function AccountPanel({
  account,
  onEdit,
}: {
  account: Account;
  onEdit: () => void;
}) {
  const pending = usePendingCount();
  const { status, lastSyncedAt } = useSyncState();
  const syncing = status === "syncing" && pending > 0;
  const signedOut = status === "signed-out";
  const synced = lastSyncedAt
    ? `Terakhir ${formatDay(toDateKey(new Date(lastSyncedAt))).toLowerCase()} jam ${formatTime(lastSyncedAt)}`
    : "";

  return (
    <View className="rounded-panel bg-secondary p-4">
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Text variant="h2">{account.name}</Text>
          <Text className="text-sm">{account.email}</Text>
        </View>
        {signedOut ? null : (
          <Button
            variant="ghost"
            size="sm"
            testID="ubah-profil"
            onPress={onEdit}
          >
            <Text>Ubah</Text>
          </Button>
        )}
      </View>
      <View className="mt-3 min-h-11 flex-row flex-wrap items-center justify-between gap-2 border-t border-foreground/15 pt-3">
        <View role="status" className="shrink flex-row items-center gap-2">
          {syncing ? (
            <ActivityIndicator size="small" className="text-foreground" />
          ) : (
            <Icon
              as={pending || signedOut ? CloudOff : CloudCheck}
              size={18}
              className="text-foreground"
            />
          )}
          <View className="shrink">
            <Text testID="status-sinkron" className="font-body-medium text-sm">
              {signedOut
                ? "Sesimu habis. Masuk lagi biar tersimpan."
                : syncing
                  ? `Mengirim ${pending} perubahan`
                  : pending
                    ? status === "error"
                      ? `${pending} perubahan belum diterima server`
                      : `${pending} perubahan menunggu jaringan`
                    : "Semua tersimpan di server"}
            </Text>
            {!signedOut && !pending && synced ? (
              <Text className="text-xs">{synced}</Text>
            ) : null}
          </View>
        </View>
        {signedOut ? (
          <Link href="/masuk" asChild>
            <Button size="sm">
              <Text>Masuk lagi</Text>
            </Button>
          </Link>
        ) : pending && !syncing ? (
          <Button
            size="sm"
            testID="kirim-sekarang"
            onPress={() => void syncNow()}
          >
            <Text>Kirim sekarang</Text>
          </Button>
        ) : null}
      </View>
    </View>
  );
}

function GuestPanel() {
  const count = useTransactions().length;
  return (
    <View className="rounded-panel bg-secondary p-4">
      <Text variant="h2">
        {count ? "Catatanmu baru ada di ponsel ini" : "Kamu belum masuk akun"}
      </Text>
      <Text className="mb-4 mt-1 text-sm">
        {count
          ? `Bikin akun biar ${count} catatan ini ikut pindah saat ganti ponsel.`
          : "Bikin akun biar catatanmu ikut pindah saat ganti ponsel."}
      </Text>
      <View className="flex-row gap-2">
        <Link href="/daftar" asChild>
          <Button className="flex-1" testID="ke-daftar">
            <Text>Buat akun</Text>
          </Button>
        </Link>
        <Link href="/masuk" asChild>
          <Button variant="ghost" className="flex-1" testID="ke-masuk">
            <Text>Masuk</Text>
          </Button>
        </Link>
      </View>
    </View>
  );
}

function SettingLink({
  href,
  icon,
  label,
  value,
  testID,
}: {
  href: Href;
  icon: LucideIcon;
  label: string;
  value: string;
  testID: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        role="link"
        testID={testID}
        aria-label={`${label}, ${value}`}
        className="min-h-[72px] flex-row items-center gap-3 border-t border-line active:bg-card"
      >
        <Icon as={icon} size={20} />
        <View className="flex-1">
          <Text className="font-body-semibold">{label}</Text>
          <Text className="text-sm text-muted-foreground">{value}</Text>
        </View>
        <Icon as={ChevronRight} size={18} />
      </Pressable>
    </Link>
  );
}

// Signing out empties this phone. Entries that never reached the server would be
// lost, so the safe choice comes first.
function SignOutSheet({ onClose }: { onClose: () => void }) {
  const pending = usePendingCount();
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    // Works offline too: the stored session is removed from the phone.
    await authClient.signOut().catch(() => undefined);
    clearLedger();
    clearExports();
    onClose();
  }

  return (
    <Sheet open onClose={onClose} label="Keluar dari akun">
      <Text variant="h2">Keluar dari akun?</Text>
      <Text className="pb-2 text-muted-foreground">
        {pending
          ? `${pending} perubahan belum terkirim dan cuma ada di ponsel ini. Kalau keluar sekarang, perubahan itu hilang.`
          : "Catatanmu tetap aman di server, tapi dihapus dari ponsel ini. Masuk lagi kapan saja buat membukanya."}
      </Text>
      <View className="flex-row gap-2">
        <Button
          variant="destructive-ghost"
          size="lg"
          className="flex-1"
          testID="konfirmasi-keluar"
          disabled={leaving}
          onPress={signOut}
        >
          <Text>{pending ? "Tetap keluar" : "Keluar"}</Text>
        </Button>
        <Button
          size="lg"
          className="flex-1"
          disabled={leaving}
          onPress={() => {
            if (pending) void syncNow();
            onClose();
          }}
        >
          <Text>{pending ? "Kirim dulu" : "Batal"}</Text>
        </Button>
      </View>
    </Sheet>
  );
}
