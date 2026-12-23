import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Check, TriangleAlert } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BudgetPeriod } from "@starter/shared/categories";
import { Chip } from "@/components/chip";
import {
  AmountDisplay,
  appendDigits,
  eraseDigit,
  Keypad,
} from "@/components/keypad";
import { BackHeader } from "@/components/screen-header";
import { PanelTabs, panelCorner } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useBudgets, useTransactions } from "@/features/ledger/hooks";
import { budgetUsage, levelOf } from "@/features/ledger/selectors";
import { saveBudget } from "@/features/ledger/store";
import { monthName, monthOf, useToday } from "@/lib/dates";
import { formatCompact, formatRupiah } from "@/lib/money";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

const PERIODS: Record<
  BudgetPeriod,
  { name: string; question: string; quick: number[] }
> = {
  daily: {
    name: "harian",
    question: "Paling banyak berapa sehari?",
    quick: [50_000, 100_000, 150_000, 200_000, 300_000],
  },
  monthly: {
    name: "bulanan",
    question: "Paling banyak berapa sebulan?",
    quick: [2_000_000, 3_000_000, 4_000_000, 5_000_000, 6_000_000],
  },
};

export default function BudgetScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const budgets = useBudgets();
  const transactions = useTransactions();
  const [period, setPeriod] = useState<BudgetPeriod>("monthly");
  const [amounts, setAmounts] = useState({
    daily: budgets.daily.amount,
    monthly: budgets.monthly.amount,
  });
  const [message, setMessage] = useState("");
  const [missing, setMissing] = useState(false);

  const { name, question, quick } = PERIODS[period];
  const saved = budgets[period];
  const amount = amounts[period];
  const unchanged = saved.isActive && saved.amount === amount;
  const spent = budgetUsage(budgets, transactions, today).find(
    (item) => item.period === period,
  )!.spent;
  const ratio = amount ? spent / amount : 0;
  const level = levelOf(spent, amount);

  function change(next: (current: number) => number) {
    setAmounts((current) => ({ ...current, [period]: next(current[period]) }));
    setMessage("");
    setMissing(false);
  }

  function save() {
    if (!amount) {
      setMissing(true);
      return;
    }
    saveBudget(period, { amount, isActive: true });
    setMessage(
      `Batas ${name} aktif. Kamu diingatkan di halaman Catat mulai 80%.`,
    );
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <BackHeader title="Batas pengeluaran" back="Pengaturan" />
        <View className="mt-4">
          <PanelTabs
            label="Periode batas"
            color={THEME.mint}
            value={period}
            onChange={(next) => {
              setPeriod(next);
              setMessage("");
              setMissing(false);
            }}
            options={[
              { value: "daily", label: "Harian" },
              { value: "monthly", label: "Bulanan" },
            ]}
          />
          <View
            className={cn(
              "gap-3 rounded-panel bg-secondary px-4 pb-4 pt-3",
              panelCorner(period === "daily" ? "left" : "right"),
            )}
          >
            <AmountDisplay question={question} amount={amount} active />
            <View className="flex-row gap-1.5">
              {quick.map((value) => (
                <Chip
                  key={value}
                  soft
                  className="flex-1"
                  label={formatCompact(value)}
                  aria-label={formatRupiah(value)}
                  testID={`cepat-${formatCompact(value)}`}
                  selected={amount === value}
                  onPress={() => change(() => value)}
                />
              ))}
            </View>
          </View>
        </View>

        <View className="mt-4 gap-1.5">
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted-foreground">
              {period === "daily" ? "Hari ini" : monthName(monthOf(today))}{" "}
              sudah keluar
            </Text>
            <Text className="font-body-semibold text-sm">
              {formatRupiah(spent)}
            </Text>
          </View>
          <View className="h-4 overflow-hidden rounded-full border border-border bg-card">
            <View
              className={cn(
                "h-full rounded-full bg-primary",
                level === "caution" && "bg-caution",
                level === "over" && "bg-destructive",
              )}
              style={{ width: `${Math.min(100, ratio * 100)}%` }}
            />
          </View>
          <View
            role={missing ? "alert" : "status"}
            className="min-h-5 flex-row items-center gap-1"
          >
            {missing || level !== "normal" ? (
              <Icon
                as={TriangleAlert}
                size={14}
                className={
                  missing || level === "over"
                    ? "text-destructive"
                    : "text-caution"
                }
              />
            ) : null}
            <Text
              testID="pemakaian-batas"
              className={cn(
                "text-sm text-muted-foreground",
                level === "caution" && "font-body-medium text-caution",
                (missing || level === "over") &&
                  "font-body-medium text-destructive",
              )}
            >
              {missing
                ? "Isi nominal batasnya dulu"
                : !amount
                  ? "Isi nominal buat lihat perbandingannya"
                  : level === "over"
                    ? `Lewat ${formatRupiah(spent - amount)} dari batas ini`
                    : `${Math.round(ratio * 100)}% terpakai, sisa ${formatRupiah(amount - spent)}`}
            </Text>
          </View>
        </View>

        <View className="mt-4">
          <Keypad
            onDigits={(digits) =>
              change((current) => appendDigits(current, digits))
            }
            onErase={() => change(eraseDigit)}
            action={{ label: "Hapus semua", onPress: () => change(() => 0) }}
          />
        </View>

        <View className="mt-4 gap-2">
          {message ? (
            <View
              role="status"
              className="min-h-14 flex-row items-center gap-2 rounded-control bg-positive-soft px-4 py-2"
            >
              <Icon as={Check} size={16} />
              <Text className="flex-1 font-body-medium text-sm">{message}</Text>
            </View>
          ) : null}
          {unchanged ? null : (
            <Button size="lg" testID="simpan-batas" onPress={save}>
              <Text>
                {saved.isActive ? "Ubah" : "Aktifkan"} batas {name}
              </Text>
            </Button>
          )}
          {saved.isActive ? (
            <Button
              variant="destructive-ghost"
              testID="matikan-batas"
              onPress={() => {
                saveBudget(period, { amount: saved.amount, isActive: false });
                setMessage(`Batas ${name} dimatikan.`);
              }}
            >
              <Text>Matikan batas {name}</Text>
            </Button>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
