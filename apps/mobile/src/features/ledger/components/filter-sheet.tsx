import { View } from "react-native";
import { CategoryGlyph } from "@/components/category-icon";
import { Chip } from "@/components/chip";
import { DateField } from "@/components/date-field";
import { Sheet, SheetHeader } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { HistoryFilter, RangeFilter } from "../selectors";
import type { Category } from "../types";

const RANGES: { value: RangeFilter; label: string }[] = [
  { value: "all", label: "Semua tanggal" },
  { value: "today", label: "Hari ini" },
  { value: "week", label: "7 hari terakhir" },
  { value: "custom", label: "Pilih tanggal" },
];

// Changes apply at once; the button only says what is behind the sheet.
export function FilterSheet({
  open,
  onClose,
  filter,
  onChange,
  categories,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  filter: HistoryFilter;
  onChange: (filter: HistoryFilter) => void;
  categories: Category[];
  resultCount: number;
}) {
  function toggle(id: string) {
    const { categoryIds } = filter;
    onChange({
      ...filter,
      categoryIds: categoryIds.includes(id)
        ? categoryIds.filter((item) => item !== id)
        : [...categoryIds, id],
    });
  }

  return (
    <Sheet open={open} onClose={onClose} label="Filter">
      <SheetHeader
        title="Filter"
        action="Reset"
        onAction={() => onChange({ ...filter, range: "all", categoryIds: [] })}
      />
      <View className="gap-2">
        <Text variant="h4">Tanggal</Text>
        <View className="flex-row flex-wrap gap-2">
          {RANGES.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={filter.range === item.value}
              onPress={() => onChange({ ...filter, range: item.value })}
            />
          ))}
        </View>
        {filter.range === "custom" ? (
          <View className="flex-row gap-2">
            <DateField
              className="flex-1"
              label="Dari tanggal"
              value={filter.from}
              onChange={(from) =>
                onChange({
                  ...filter,
                  from,
                  to: from > filter.to ? from : filter.to,
                })
              }
            />
            <DateField
              className="flex-1"
              label="Sampai tanggal"
              value={filter.to}
              onChange={(to) =>
                onChange({
                  ...filter,
                  to,
                  from: to < filter.from ? to : filter.from,
                })
              }
            />
          </View>
        ) : null}
      </View>
      <View className="gap-2">
        <Text variant="h4">Kategori</Text>
        <View className="flex-row flex-wrap gap-2">
          {categories.map((item) => (
            <Chip
              key={item.id}
              // Both kinds have a "Lainnya".
              label={
                filter.type === "all" &&
                item.type === "income" &&
                item.name === "Lainnya"
                  ? "Masuk lainnya"
                  : item.name
              }
              className="pl-2"
              selected={filter.categoryIds.includes(item.id)}
              onPress={() => toggle(item.id)}
            >
              <View
                className="size-7 items-center justify-center rounded-full"
                style={{ backgroundColor: item.color }}
              >
                <CategoryGlyph icon={item.icon} size={15} />
              </View>
            </Chip>
          ))}
        </View>
      </View>
      <Button size="lg" testID="terapkan-filter" onPress={onClose}>
        <Text>
          {resultCount
            ? `Lihat ${resultCount} catatan`
            : "Nggak ada yang cocok, tutup"}
        </Text>
      </Button>
    </Sheet>
  );
}
