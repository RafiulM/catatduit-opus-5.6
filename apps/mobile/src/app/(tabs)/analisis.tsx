import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Link, useRouter } from "expo-router";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  TriangleAlert,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryBadge } from "@/components/category-icon";
import { ScreenHeader } from "@/components/screen-header";
import { Strand } from "@/components/strand";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { DailyChart } from "@/features/ledger/components/daily-chart";
import { Donut } from "@/features/ledger/components/donut";
import {
  useBudgets,
  useCategories,
  useTransactions,
} from "@/features/ledger/hooks";
import {
  dailySpending,
  monthSummary,
  spendingByCategory,
} from "@/features/ledger/selectors";
import {
  addMonths,
  dateInMonth,
  dayOf,
  formatMonth,
  formatShortDate,
  monthName,
  monthOf,
  useToday,
} from "@/lib/dates";
import { formatNumber, formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const today = useToday();
  const transactions = useTransactions();
  const categories = useCategories();
  const budgets = useBudgets();

  const currentMonth = monthOf(today);
  const oldest = transactions.at(-1)?.transactionDate;
  const firstMonth = oldest ? monthOf(oldest) : currentMonth;
  // null follows the calendar into the next month.
  const [picked, setPicked] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const month = picked ?? currentMonth;
  const isCurrent = month === currentMonth;
  const summary = monthSummary(transactions, month);
  const parts = spendingByCategory(summary.entries, categories);
  const days = dailySpending(summary.entries, month);
  const elapsed = isCurrent ? dayOf(today) : days.length;
  const { income, spent, remaining, percent, level } = summary;
  const scale = Math.max(income, spent, 1);
  const daily = budgets.daily;
  const reference =
    daily.isActive && daily.amount
      ? { label: "Batas harian", value: daily.amount }
      : {
          label: "Rata-rata per hari",
          value: Math.round(spent / elapsed / 1000) * 1000,
        };

  function changeMonth(offset: number) {
    const next = addMonths(month, offset);
    setPicked(next === currentMonth ? null : next);
    setCategoryId(null);
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <ScreenHeader title="Analisis">
          <View className="-mr-3 flex-row items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Bulan sebelumnya"
              testID="bulan-sebelumnya"
              disabled={month <= firstMonth}
              onPress={() => changeMonth(-1)}
            >
              <Icon as={ChevronLeft} size={20} />
            </Button>
            <Text
              aria-live="polite"
              className="min-w-28 text-center font-body-semibold text-sm"
            >
              {formatMonth(month)}
            </Text>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Bulan berikutnya"
              testID="bulan-berikutnya"
              disabled={isCurrent}
              onPress={() => changeMonth(1)}
            >
              <Icon as={ChevronRight} size={20} />
            </Button>
          </View>
        </ScreenHeader>

        <Text className="font-body-medium text-sm text-muted-foreground">
          {remaining < 0
            ? "Kurang"
            : isCurrent
              ? "Sisa uang sampai hari ini"
              : "Sisa uang akhir bulan"}
        </Text>
        <Text
          testID="sisa-bulan"
          numberOfLines={1}
          adjustsFontSizeToFit
          className="font-display text-hero"
        >
          {formatRupiah(Math.abs(remaining))}
        </Text>
        <View className="mt-3 gap-3">
          <View className="gap-1">
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted-foreground">Masuk</Text>
              <Text className="font-body-semibold text-sm">
                {formatRupiah(income)}
              </Text>
            </View>
            <View
              className="h-4 min-w-1 rounded-full bg-primary"
              style={{ width: `${(income / scale) * 100}%` }}
            />
          </View>
          <View className="gap-1">
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted-foreground">
                Keluar{income ? `, ${percent}% dari pemasukan` : ""}
              </Text>
              <Text className="font-body-semibold text-sm">
                {formatRupiah(spent)}
              </Text>
            </View>
            {spent ? (
              <View style={{ width: `${(spent / scale) * 100}%` }}>
                <Strand parts={parts} focusId={categoryId} />
              </View>
            ) : null}
          </View>
        </View>

        {level !== "normal" ? (
          <View
            role="status"
            testID="kartu-boncos"
            className={cn(
              "mt-4 rounded-sheet px-4 pb-1 pt-4",
              level === "over" ? "bg-destructive" : "bg-caution-strong",
            )}
          >
            <View className="flex-row items-center gap-2">
              <Icon
                as={TriangleAlert}
                size={20}
                className={level === "over" ? "text-white" : undefined}
              />
              <Text
                variant="h2"
                className={level === "over" ? "text-white" : undefined}
              >
                {level === "over"
                  ? `Boncos ${formatRupiah(-remaining)}`
                  : "Hampir boncos"}
              </Text>
            </View>
            <Text
              className={cn("mt-1 text-sm", level === "over" && "text-white")}
            >
              {level === "over"
                ? `Pengeluaran ${monthName(month)} lewat dari pemasukan.`
                : `${percent}% pemasukan ${monthName(month)} sudah terpakai.`}{" "}
              Paling banyak ke {parts[0].name}, {formatRupiah(parts[0].value)}.
            </Text>
            <Link href="/pengaturan/batas" asChild>
              <Pressable role="link" className="min-h-11 justify-center">
                <Text
                  className={cn(
                    "font-body-semibold text-sm underline",
                    level === "over" && "text-white",
                  )}
                >
                  Atur batas pengeluaran
                </Text>
              </Pressable>
            </Link>
          </View>
        ) : null}

        {spent ? (
          <>
            <View className="mt-8 gap-4">
              <Text variant="h2">Uangnya ke mana</Text>
              <Donut
                parts={parts}
                selectedId={categoryId}
                onSelect={setCategoryId}
              />
              <View>
                {parts.map((item) => {
                  const selected = item.id === categoryId;
                  return (
                    <Pressable
                      key={item.id}
                      role="button"
                      aria-pressed={selected}
                      onPress={() => setCategoryId(selected ? null : item.id)}
                      className={cn(
                        "-mx-2 flex-row items-center gap-3 rounded-control border-2 border-transparent px-1.5 py-1 active:bg-card",
                        selected && "border-foreground bg-card",
                      )}
                    >
                      <CategoryBadge category={item} />
                      <Text
                        numberOfLines={1}
                        className="flex-1 font-body-medium"
                      >
                        {item.name}
                      </Text>
                      <Text className="font-body-semibold">
                        {formatRupiah(item.value)}
                      </Text>
                      <Text className="w-10 text-right text-sm text-muted-foreground">
                        {Math.round((item.value / spent) * 100)}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="mt-8">
              <Text variant="h2">Tren harian</Text>
              <DailyChart
                key={month}
                month={month}
                days={days}
                elapsed={elapsed}
                today={today}
                reference={reference}
              />
              <Button
                variant="ghost"
                size="sm"
                className="-ml-3 mt-1 self-start"
                aria-expanded={showTable}
                onPress={() => setShowTable(!showTable)}
              >
                <Text>Lihat angka per hari</Text>
                <Icon as={showTable ? ChevronUp : ChevronDown} size={16} />
              </Button>
              {showTable ? (
                <View className="flex-row flex-wrap justify-between">
                  {days.slice(0, elapsed).map((value, index) => (
                    <View
                      key={index}
                      className="w-[46%] flex-row justify-between border-b border-line py-1.5"
                    >
                      <Text className="text-sm text-muted-foreground">
                        {formatShortDate(dateInMonth(month, index + 1), today)}
                      </Text>
                      <Text className="text-sm">{formatNumber(value)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <View className="mt-8 items-start gap-2">
            <Text variant="h2">Belum ada pengeluaran bulan ini</Text>
            <Text className="pb-2 text-muted-foreground">
              Grafiknya muncul setelah catatan pertama.
            </Text>
            {isCurrent ? (
              <Button onPress={() => router.navigate("/")}>
                <Text>Catat pengeluaran</Text>
              </Button>
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
