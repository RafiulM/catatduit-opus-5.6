import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Check, Download } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Chip } from "@/components/chip";
import { DateField } from "@/components/date-field";
import { FormError } from "@/components/form-field";
import { BackHeader } from "@/components/screen-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CSV_COLUMNS, csvRows, toCsv } from "@/features/ledger/csv";
import { shareCsv } from "@/features/ledger/export-file";
import { useCategories, useTransactions } from "@/features/ledger/hooks";
import { addDays, monthName, monthOf, useToday } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Range = "month" | "week" | "custom";
const PREVIEW_ROWS = 6;
const COLUMN_WIDTHS = [104, 76, 104, 96, 180];

export default function ExportScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const transactions = useTransactions();
  const categories = useCategories();
  const [range, setRange] = useState<Range>("month");
  const [custom, setCustom] = useState({
    from: `${monthOf(today)}-01`,
    to: today,
  });
  const [done, setDone] = useState("");
  const [failed, setFailed] = useState(false);

  const { from, to } =
    range === "month"
      ? { from: `${monthOf(today)}-01`, to: today }
      : range === "week"
        ? { from: addDays(today, -6), to: today }
        : custom;
  const rows = csvRows(
    transactions.filter(
      (item) => item.transactionDate >= from && item.transactionDate <= to,
    ),
    categories,
  );

  function choose(next: Range) {
    setRange(next);
    setDone("");
  }

  async function share() {
    setDone("");
    setFailed(false);
    const name = `catat-duit_${from}_${to}.csv`;
    try {
      await shareCsv(name, toCsv(rows));
      setDone(name);
    } catch {
      setFailed(true);
    }
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <BackHeader title="Ekspor data" back="Pengaturan" />
        <Text className="mt-1 text-muted-foreground">
          Catatanmu jadi file CSV, bisa dibuka di Excel atau Google Sheets.
        </Text>

        <View className="mt-6 flex-row flex-wrap gap-2">
          <Chip
            label={monthName(monthOf(today))}
            className="px-3"
            selected={range === "month"}
            onPress={() => choose("month")}
          />
          <Chip
            label="7 hari terakhir"
            className="px-3"
            testID="rentang-minggu"
            selected={range === "week"}
            onPress={() => choose("week")}
          />
          <Chip
            label="Pilih tanggal"
            className="px-3"
            selected={range === "custom"}
            onPress={() => choose("custom")}
          />
        </View>
        {range === "custom" ? (
          <View className="mt-4 flex-row gap-2">
            <View className="flex-1 gap-1.5">
              <Text variant="h4">Dari</Text>
              <DateField
                label="Dari tanggal"
                value={custom.from}
                onChange={(value) => {
                  setDone("");
                  setCustom({
                    from: value,
                    to: value > custom.to ? value : custom.to,
                  });
                }}
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text variant="h4">Sampai</Text>
              <DateField
                label="Sampai tanggal"
                value={custom.to}
                onChange={(value) => {
                  setDone("");
                  setCustom({
                    from: value < custom.from ? value : custom.from,
                    to: value,
                  });
                }}
              />
            </View>
          </View>
        ) : null}

        <View className="mb-2 mt-6 flex-row items-baseline justify-between">
          <Text variant="h2">Isi file</Text>
          <Text
            role="status"
            testID="jumlah-ekspor"
            className="text-sm text-muted-foreground"
          >
            {rows.length} catatan
          </Text>
        </View>
        {rows.length ? (
          <View className="overflow-hidden rounded-control border border-border bg-card">
            <ScrollView horizontal>
              <View>
                <PreviewRow number="" cells={[...CSV_COLUMNS]} header />
                {rows.slice(0, PREVIEW_ROWS).map((row, index) => (
                  <PreviewRow
                    key={row.id}
                    number={String(index + 1)}
                    cells={row.cells}
                  />
                ))}
              </View>
            </ScrollView>
            {rows.length > PREVIEW_ROWS ? (
              <Text className="px-3 py-2 text-sm text-muted-foreground">
                dan {rows.length - PREVIEW_ROWS} baris lagi
              </Text>
            ) : null}
          </View>
        ) : (
          <Text className="text-muted-foreground">
            Nggak ada catatan di rentang ini. Pilih tanggal lain.
          </Text>
        )}

        <View className="mt-6 gap-2">
          {failed ? (
            <FormError>Filenya gagal dibuat. Coba lagi.</FormError>
          ) : null}
          <Button
            size="lg"
            testID="ekspor-csv"
            disabled={rows.length === 0}
            onPress={share}
          >
            <Icon as={Download} size={18} />
            <Text>
              {rows.length
                ? `Ekspor ${rows.length} catatan`
                : "Belum ada yang bisa diekspor"}
            </Text>
          </Button>
          {done ? (
            <View
              role="status"
              className="flex-row items-center gap-2 rounded-control bg-positive-soft px-4 py-3"
            >
              <Icon as={Check} size={16} />
              <Text className="flex-1 font-body-medium text-sm">
                {done} dibuat
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function PreviewRow({
  number,
  cells,
  header = false,
}: {
  number: string;
  cells: string[];
  header?: boolean;
}) {
  return (
    <View
      className={cn("flex-row border-b border-line", header && "bg-secondary")}
    >
      <Text
        className={cn(
          "w-9 border-r border-line py-2 text-center text-sm text-muted-foreground",
          !header && "bg-muted",
        )}
      >
        {number}
      </Text>
      {cells.map((cell, index) => (
        <Text
          key={index}
          numberOfLines={1}
          className={cn(
            "border-r border-line px-3 py-2 text-sm",
            header && "font-body-semibold",
            index === 3 && "text-right",
          )}
          style={{ width: COLUMN_WIDTHS[index] }}
        >
          {cell}
        </Text>
      ))}
    </View>
  );
}
