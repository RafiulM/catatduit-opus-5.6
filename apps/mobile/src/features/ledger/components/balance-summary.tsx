import { View } from "react-native";
import { TriangleAlert } from "lucide-react-native";
import { Strand } from "@/components/strand";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { monthName, monthOf } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useBudgets, useCategories } from "../hooks";
import {
  budgetUsage,
  monthSummary,
  spendingByCategory,
  spendingNotice,
} from "../selectors";
import type { Transaction } from "../types";

// This month at the top of the home screen: what is left, where it went, and
// one warning when spending gets close to income or to a limit.
export function BalanceSummary({
  transactions,
  today,
  focusId,
}: {
  transactions: Transaction[];
  today: string;
  focusId: string | null;
}) {
  const categories = useCategories();
  const budgets = useBudgets();
  const month = monthOf(today);
  const summary = monthSummary(transactions, month);
  const usage = budgetUsage(budgets, transactions, today);
  const notice = spendingNotice(summary, usage);
  const parts = spendingByCategory(summary.entries, categories);
  const hasIncome = summary.income > 0;

  return (
    <View>
      <View className="min-h-6 flex-row items-center justify-between gap-3">
        <Text className="font-body-medium text-sm text-muted-foreground">
          {hasIncome ? "Sisa uang" : "Keluar bulan"} {monthName(month)}
        </Text>
        <View
          role="status"
          testID="peringatan"
          className={cn(
            "min-h-6 shrink flex-row items-center gap-1 rounded-full",
            notice.level === "caution" && "bg-caution-soft px-2",
            notice.level === "over" && "bg-destructive-soft px-2",
          )}
        >
          {notice.level !== "normal" ? (
            <Icon
              as={TriangleAlert}
              size={12}
              className={
                notice.level === "over" ? "text-destructive" : "text-caution"
              }
            />
          ) : null}
          <Text
            numberOfLines={1}
            className={cn(
              "font-body-medium text-xs text-muted-foreground",
              notice.level === "caution" && "text-caution",
              notice.level === "over" && "text-destructive",
            )}
          >
            {notice.text}
          </Text>
        </View>
      </View>
      <Text
        testID="sisa-uang"
        numberOfLines={1}
        adjustsFontSizeToFit
        className="font-display text-title"
      >
        {formatRupiah(hasIncome ? summary.remaining : summary.spent)}
      </Text>
      <View className="mt-2">
        <Strand
          parts={parts}
          rest={Math.max(0, summary.remaining)}
          focusId={focusId}
          label={
            parts.length
              ? undefined
              : "Belum ada pengeluaran yang dicatat bulan ini"
          }
        />
      </View>
      <View className="mt-2 flex-row flex-wrap justify-between gap-x-4">
        <Text className="text-sm text-muted-foreground">
          Hari ini keluar{" "}
          <Text testID="keluar-hari-ini" className="font-body-semibold text-sm">
            {formatRupiah(usage[0].spent)}
          </Text>
        </Text>
        <Text className="text-sm text-muted-foreground">
          Masuk{" "}
          <Text className="font-body-semibold text-sm">
            {formatRupiah(summary.income)}
          </Text>
        </Text>
      </View>
    </View>
  );
}
