import { Pressable, View } from "react-native";
import { CategoryBadge } from "@/components/category-icon";
import { Text } from "@/components/ui/text";
import type { Category } from "@/features/ledger/types";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function CategoryGrid({
  categories,
  selectedId,
  onSelect,
}: {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <View
      role="radiogroup"
      aria-label="Kategori"
      className="-mx-0.5 flex-row flex-wrap"
    >
      {categories.map((category) => {
        const selected = category.id === selectedId;
        return (
          <View key={category.id} className="w-1/4 p-0.5">
            <Pressable
              role="radio"
              aria-checked={selected}
              aria-label={category.name}
              testID={`kategori-${category.name.toLowerCase()}`}
              onPress={() => onSelect(category.id)}
              className={cn(
                "items-center gap-1 rounded-control border-2 border-transparent py-1 active:bg-card",
                selected && "border-foreground",
              )}
              style={selected ? { backgroundColor: category.color } : undefined}
            >
              <CategoryBadge
                category={category}
                color={selected ? THEME.card : undefined}
              />
              <Text numberOfLines={1} className="font-body-medium text-sm">
                {category.name}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
