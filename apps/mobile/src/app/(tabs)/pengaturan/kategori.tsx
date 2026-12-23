import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Pencil, Plus } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TransactionType } from "@starter/shared/categories";
import { CategoryBadge } from "@/components/category-icon";
import { BackHeader } from "@/components/screen-header";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CategorySheet } from "@/features/ledger/components/category-sheet";
import { useCategories, useTransactions } from "@/features/ledger/hooks";
import { updateCategory } from "@/features/ledger/store";
import type { Category } from "@/features/ledger/types";
import { monthOf, useToday } from "@/lib/dates";
import { cn } from "@/lib/utils";

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const month = monthOf(useToday());
  const transactions = useTransactions();
  const [type, setType] = useState<TransactionType>("expense");
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [message, setMessage] = useState("");

  const categories = useCategories().filter((item) => item.type === type);
  const own = categories.filter((item) => !item.isDefault && !item.isArchived);
  const hidden = categories.filter((item) => item.isArchived);
  const builtIn = categories.filter((item) => item.isDefault);

  function usage(id: string) {
    const count = transactions.filter(
      (item) =>
        item.categoryId === id && monthOf(item.transactionDate) === month,
    ).length;
    return count ? `${count} catatan bulan ini` : "Belum dipakai bulan ini";
  }

  function open(target: Category | "new") {
    setMessage("");
    setEditing(target);
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <BackHeader title="Kategori" back="Pengaturan" />
        <View className="mt-4">
          <Segmented
            label="Jenis kategori"
            value={type}
            onChange={(next) => {
              setType(next);
              setMessage("");
            }}
            options={[
              { value: "expense", label: "Pengeluaran" },
              { value: "income", label: "Pemasukan" },
            ]}
          />
        </View>

        <Text variant="h2" className="mt-6">
          Buatanmu
        </Text>
        <Text
          role="status"
          className={cn(
            "mt-1 text-sm text-muted-foreground",
            message && "font-body-medium text-primary",
          )}
        >
          {message ||
            (own.length
              ? "Ketuk buat mengubah nama, ikon, atau warnanya."
              : "Belum ada. Bikin yang sesuai kebiasaanmu, misalnya sekolah atau hewan.")}
        </Text>
        <View className="mt-2">
          {own.map((item) => (
            <Pressable
              key={item.id}
              role="button"
              aria-label={`Ubah ${item.name}`}
              className="-mx-2 rounded-control px-2 active:bg-card"
              onPress={() => open(item)}
            >
              <CategoryRow category={item} detail={usage(item.id)}>
                <Icon as={Pencil} size={16} />
              </CategoryRow>
            </Pressable>
          ))}
        </View>
        <Button
          size="lg"
          className="mt-2"
          testID="tambah-kategori"
          onPress={() => open("new")}
        >
          <Icon as={Plus} size={18} />
          <Text>Tambah kategori</Text>
        </Button>

        {hidden.length ? (
          <View className="mt-4">
            <Text variant="h4">Disembunyikan</Text>
            {hidden.map((item) => (
              <CategoryRow
                key={item.id}
                category={item}
                detail={usage(item.id)}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    updateCategory(item.id, { isArchived: false });
                    setMessage(`${item.name} ditampilkan lagi`);
                  }}
                >
                  <Text>Tampilkan</Text>
                </Button>
              </CategoryRow>
            ))}
          </View>
        ) : null}

        <Text variant="h2" className="mb-2 mt-8">
          Bawaan
        </Text>
        {builtIn.map((item) => (
          <View key={item.id} className="border-t border-line">
            <CategoryRow category={item} detail={usage(item.id)} />
          </View>
        ))}
      </ScrollView>

      {editing ? (
        <CategorySheet
          category={editing === "new" ? null : editing}
          type={type}
          takenNames={categories
            .filter((item) => editing === "new" || item.id !== editing.id)
            .map((item) => item.name)}
          onClose={() => setEditing(null)}
          onDone={(text) => {
            setEditing(null);
            setMessage(text);
          }}
        />
      ) : null}
    </View>
  );
}

function CategoryRow({
  category,
  detail,
  children,
}: {
  category: Category;
  detail: string;
  children?: React.ReactNode;
}) {
  return (
    <View className="min-h-16 flex-row items-center gap-3">
      <CategoryBadge category={category} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium">
          {category.name}
        </Text>
        <Text className="text-sm text-muted-foreground">{detail}</Text>
      </View>
      {children}
    </View>
  );
}
