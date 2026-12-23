import { View } from "react-native";
import { CategoryBadge } from "@/components/category-icon";
import { Text } from "@/components/ui/text";
import type { Category, Transaction } from "@/features/ledger/types";
import { formatTime } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

export const signedRupiah = ({
  type,
  amount,
}: Pick<Transaction, "type" | "amount">) =>
  `${type === "income" ? "+" : "-"}${formatRupiah(amount)}`;

export function TransactionRow({
  transaction,
  category,
  waiting,
}: {
  transaction: Transaction;
  category: Category;
  // Saved here, not on the server yet.
  waiting: boolean;
}) {
  const time = formatTime(transaction.createdAt);
  return (
    <View className="min-h-16 flex-row items-center gap-3">
      <CategoryBadge category={category} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-body-medium">
          {transaction.note || category.name}
        </Text>
        <Text numberOfLines={1} className="text-sm text-muted-foreground">
          {waiting
            ? "Menunggu terkirim"
            : transaction.note
              ? `${category.name}, ${time}`
              : time}
        </Text>
      </View>
      <Text
        className={cn(
          "font-body-semibold",
          transaction.type === "income" && "text-primary",
        )}
      >
        {signedRupiah(transaction)}
      </Text>
    </View>
  );
}
