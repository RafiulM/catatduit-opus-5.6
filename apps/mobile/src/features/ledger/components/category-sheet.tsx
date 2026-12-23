import { useState } from "react";
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  type CategoryColor,
  type CategoryIcon,
} from "@starter/shared/categories";
import type { TransactionType } from "@starter/shared/categories";
import { MAX_CATEGORY_NAME_LENGTH } from "@starter/shared/validators/sync";
import { CategoryBadge, CategoryGlyph } from "@/components/category-icon";
import { FormField } from "@/components/form-field";
import { Sheet, SheetHeader } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { addCategory, updateCategory } from "../store";
import type { Category } from "../types";

const ICON_NAMES: Record<CategoryIcon, string> = {
  utensils: "Makan",
  bike: "Sepeda",
  "shopping-basket": "Belanja",
  "receipt-text": "Struk",
  popcorn: "Popcorn",
  "heart-pulse": "Kesehatan",
  house: "Rumah",
  shapes: "Lainnya",
  banknote: "Uang",
  sparkles: "Bintang",
  gift: "Hadiah",
  "paw-print": "Hewan",
  baby: "Anak",
  "graduation-cap": "Sekolah",
  "hand-heart": "Sedekah",
  coffee: "Kopi",
  fuel: "Bensin",
  wifi: "Internet",
  shirt: "Baju",
  dumbbell: "Olahraga",
  plane: "Liburan",
  "book-open": "Buku",
  "gamepad-2": "Gim",
  hammer: "Perbaikan",
  sprout: "Tanaman",
  store: "Toko",
};
const COLOR_NAMES: Record<keyof typeof CATEGORY_COLORS, string> = {
  limau: "Limau",
  hijauMuda: "Hijau muda",
  toska: "Toska",
  hijau: "Hijau",
  biruMuda: "Biru muda",
  biru: "Biru",
  ungu: "Ungu",
  merahMuda: "Merah muda",
  terakota: "Terakota",
  kuning: "Kuning",
  abu: "Abu-abu",
};
// Six per row: 16.6% instead of w-1/6, whose rounding pushes the sixth down.
// Icons the built-in categories do not use come first.
const ICONS = [...CATEGORY_ICONS.slice(11), ...CATEGORY_ICONS.slice(0, 11)];

export function CategorySheet({
  category,
  type,
  takenNames,
  onClose,
  onDone,
}: {
  // null adds a new one.
  category: Category | null;
  type: TransactionType;
  takenNames: string[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState<CategoryIcon>(category?.icon ?? ICONS[0]);
  const [color, setColor] = useState<CategoryColor>(
    category?.color ?? CATEGORY_COLORS.hijauMuda,
  );
  const [showErrors, setShowErrors] = useState(false);
  const trimmed = name.trim();
  const error = !trimmed
    ? "Kasih nama dulu"
    : takenNames.some((item) => item.toLowerCase() === trimmed.toLowerCase())
      ? "Nama ini sudah dipakai"
      : "";

  function save() {
    if (error) {
      setShowErrors(true);
      return;
    }
    if (category) {
      updateCategory(category.id, { name: trimmed, icon, color });
      onDone(`${trimmed} diperbarui`);
    } else {
      addCategory({ name: trimmed, type, icon, color });
      onDone(`${trimmed} siap dipakai di halaman Catat`);
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      label={category ? "Ubah kategori" : "Kategori baru"}
    >
      <SheetHeader
        title={
          category
            ? "Ubah kategori"
            : type === "expense"
              ? "Kategori pengeluaran baru"
              : "Kategori pemasukan baru"
        }
        onAction={onClose}
      />
      <View
        className="flex-row items-center gap-4 rounded-panel p-4"
        style={{ backgroundColor: color }}
      >
        <CategoryBadge
          category={{ icon, color }}
          color={THEME.card}
          className="size-14"
        />
        <View className="flex-1">
          <FormField
            label="Nama kategori"
            testID="nama-kategori"
            placeholder="Mis. Sekolah"
            maxLength={MAX_CATEGORY_NAME_LENGTH}
            returnKeyType="done"
            value={name}
            onChangeText={setName}
          />
        </View>
      </View>
      {showErrors && error ? (
        <Text role="alert" className="-mt-2 text-sm text-destructive">
          {error}
        </Text>
      ) : null}

      <View className="gap-1.5">
        <Text variant="h4">Ikon</Text>
        <View
          role="radiogroup"
          aria-label="Ikon"
          className="flex-row flex-wrap"
        >
          {ICONS.map((item) => (
            <Pressable
              key={item}
              role="radio"
              aria-checked={item === icon}
              aria-label={ICON_NAMES[item]}
              onPress={() => setIcon(item)}
              className={cn(
                "h-12 w-[16.6%] items-center justify-center rounded-control border-2 border-transparent",
                item === icon && "border-foreground bg-card",
              )}
            >
              <CategoryGlyph icon={item} />
            </Pressable>
          ))}
        </View>
      </View>
      <View className="gap-1.5">
        <Text variant="h4">Warna</Text>
        <View
          role="radiogroup"
          aria-label="Warna"
          className="-mx-1 flex-row flex-wrap"
        >
          {(
            Object.entries(CATEGORY_COLORS) as [
              keyof typeof CATEGORY_COLORS,
              CategoryColor,
            ][]
          ).map(([key, value]) => (
            <View key={key} className="w-[16.6%] p-1">
              <Pressable
                role="radio"
                aria-checked={value === color}
                aria-label={COLOR_NAMES[key]}
                onPress={() => setColor(value)}
                className={cn(
                  "h-11 items-center justify-center rounded-control border-2 border-transparent",
                  value === color && "border-foreground",
                )}
                style={{ backgroundColor: value }}
              >
                {value === color ? <Icon as={Check} size={18} /> : null}
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      <Button size="lg" testID="simpan-kategori" onPress={save}>
        <Text>{category ? "Simpan perubahan" : "Tambah kategori"}</Text>
      </Button>
      {category ? (
        <Button
          variant="ghost"
          onPress={() => {
            updateCategory(category.id, { isArchived: true });
            onDone(`${category.name} disembunyikan, catatan lamanya tetap ada`);
          }}
        >
          <Text>Sembunyikan kategori ini</Text>
        </Button>
      ) : null}
    </Sheet>
  );
}
