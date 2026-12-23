import { useState } from "react";
import { Pressable, SectionList, View } from "react-native";
import { useRouter } from "expo-router";
import { Search, SlidersHorizontal, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/screen-header";
import { Segmented } from "@/components/segmented";
import { Strand } from "@/components/strand";
import { SyncLabel } from "@/components/sync-label";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { FilterSheet } from "@/features/ledger/components/filter-sheet";
import { TransactionSheet } from "@/features/ledger/components/transaction-sheet";
import {
  useAccount,
  useCategories,
  useCategoryOf,
  useTransactions,
} from "@/features/ledger/hooks";
import {
  filterHistory,
  groupByDay,
  spendingByCategory,
  sumOf,
  type HistoryFilter,
} from "@/features/ledger/selectors";
import { restoreTransaction } from "@/features/ledger/store";
import type { Transaction } from "@/features/ledger/types";
import { formatDay, monthOf, useToday } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const today = useToday();
  const transactions = useTransactions();
  const categories = useCategories();
  const categoryOf = useCategoryOf();
  const signedIn = Boolean(useAccount());

  const noFilter: HistoryFilter = {
    query: "",
    type: "all",
    categoryIds: [],
    range: "all",
    from: `${monthOf(today)}-01`,
    to: today,
  };
  const [filter, setFilter] = useState(noFilter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    previous: Transaction;
  } | null>(null);

  const results = filterHistory(transactions, categories, filter, today);
  const earned = sumOf(results, "income");
  const spent = sumOf(results, "expense");
  const activeFilters =
    filter.categoryIds.length + (filter.range === "all" ? 0 : 1);
  const isFiltered =
    Boolean(filter.query.trim()) || filter.type !== "all" || activeFilters > 0;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <SectionList
        className="flex-1"
        contentContainerClassName="px-6 pb-24"
        sections={groupByDay(results)}
        keyExtractor={(item) => item.clientId}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View className="gap-3 pb-3">
            <ScreenHeader title="Riwayat">
              <SyncLabel />
            </ScreenHeader>
            <View className="flex-row gap-2">
              <View className="flex-1 justify-center">
                <Input
                  className={cn("pl-10", filter.query && "pr-11")}
                  aria-label="Cari catatan"
                  testID="cari"
                  placeholder="Cari bensin atau 25000"
                  returnKeyType="search"
                  autoCorrect={false}
                  value={filter.query}
                  onChangeText={(query) => setFilter({ ...filter, query })}
                />
                <View className="absolute left-3" pointerEvents="none">
                  <Icon as={Search} size={18} />
                </View>
                {filter.query ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-0.5"
                    aria-label="Hapus pencarian"
                    onPress={() => setFilter({ ...filter, query: "" })}
                  >
                    <Icon as={X} size={18} />
                  </Button>
                ) : null}
              </View>
              <Button
                variant={activeFilters ? "secondary" : "outline"}
                className="min-h-12"
                testID="buka-filter"
                onPress={() => setFilterOpen(true)}
              >
                <Icon as={SlidersHorizontal} size={16} />
                <Text>Filter{activeFilters ? ` ${activeFilters}` : ""}</Text>
              </Button>
            </View>
            <Segmented
              label="Jenis transaksi"
              value={filter.type}
              onChange={(type) =>
                setFilter({ ...filter, type, categoryIds: [] })
              }
              options={[
                { value: "all", label: "Semua" },
                { value: "expense", label: "Keluar" },
                { value: "income", label: "Masuk" },
              ]}
            />
            {results.length ? (
              <View className="gap-2 pt-1">
                <View
                  role="status"
                  className="flex-row flex-wrap justify-between gap-x-4"
                >
                  <Text
                    testID="jumlah-catatan"
                    className="text-sm text-muted-foreground"
                  >
                    {results.length} catatan
                  </Text>
                  <View className="flex-row flex-wrap gap-x-3">
                    {earned ? (
                      <Text className="text-sm text-muted-foreground">
                        Masuk{" "}
                        <Text className="font-body-semibold text-sm">
                          {formatRupiah(earned)}
                        </Text>
                      </Text>
                    ) : null}
                    {spent ? (
                      <Text className="text-sm text-muted-foreground">
                        Keluar{" "}
                        <Text className="font-body-semibold text-sm">
                          {formatRupiah(spent)}
                        </Text>
                      </Text>
                    ) : null}
                  </View>
                </View>
                {spent ? (
                  <Strand parts={spendingByCategory(results, categories)} />
                ) : null}
              </View>
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View className="flex-row items-baseline justify-between gap-3 border-b border-line bg-background py-2">
            <Text variant="h4">{formatDay(section.date, today)}</Text>
            {section.spent ? (
              <Text className="text-sm text-muted-foreground">
                Keluar {formatRupiah(section.spent)}
              </Text>
            ) : null}
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            role="button"
            testID="baris-catatan"
            className="-mx-2 rounded-control px-2 active:bg-card"
            onPress={() => {
              setNotice(null);
              setSelected(item);
            }}
          >
            <TransactionRow
              transaction={item}
              category={categoryOf(item)}
              waiting={signedIn && item.pending}
            />
          </Pressable>
        )}
        renderSectionFooter={() => <View className="h-4" />}
        ListEmptyComponent={
          <View className="items-start gap-3 pt-6">
            <Text variant="h2">
              {isFiltered
                ? "Nggak ada catatan yang cocok"
                : "Belum ada catatan"}
            </Text>
            <Text className="text-muted-foreground">
              {isFiltered
                ? "Coba kata lain, atau longgarkan filternya."
                : "Catat pengeluaran pertamamu, nanti muncul di sini."}
            </Text>
            {isFiltered ? (
              <Button variant="secondary" onPress={() => setFilter(noFilter)}>
                <Text>Tampilkan semua</Text>
              </Button>
            ) : (
              <Button onPress={() => router.navigate("/")}>
                <Text>Catat sekarang</Text>
              </Button>
            )}
          </View>
        }
      />

      {notice ? (
        <View
          role="status"
          className="absolute inset-x-4 bottom-3 min-h-14 flex-row items-center gap-1 rounded-control bg-foreground pl-4 pr-1"
        >
          <Text
            numberOfLines={1}
            className="flex-1 font-body-medium text-sm text-white"
          >
            {notice.text}
          </Text>
          <Button
            variant="ghost"
            size="sm"
            className="active:bg-white/10"
            testID="urungkan"
            onPress={() => {
              restoreTransaction(notice.previous);
              setNotice(null);
            }}
          >
            <Text className="text-lime">Urungkan</Text>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="active:bg-white/10"
            aria-label="Tutup pesan"
            onPress={() => setNotice(null)}
          >
            <Icon as={X} size={18} className="text-white" />
          </Button>
        </View>
      ) : null}

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filter={filter}
        onChange={setFilter}
        categories={categories.filter(
          (item) => filter.type === "all" || item.type === filter.type,
        )}
        resultCount={results.length}
      />
      <TransactionSheet
        // A fresh sheet per entry: no draft from the previous one.
        key={selected?.clientId ?? "none"}
        transaction={selected}
        onClose={() => setSelected(null)}
        onChanged={(text, previous) => {
          setSelected(null);
          setNotice({ text, previous });
        }}
      />
    </View>
  );
}
