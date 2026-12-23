import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  ScrollView,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
  type TextInputInstance,
} from "react-native";
import { Portal } from "@rn-primitives/portal";
import { Link, useFocusEffect } from "expo-router";
import { Check, CircleAlert } from "lucide-react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { siteConfig } from "@starter/shared/site";
import type { TransactionType } from "@starter/shared/categories";
import { MAX_NOTE_LENGTH } from "@starter/shared/validators/sync";
import { CategoryGrid } from "@/components/category-grid";
import { Chip } from "@/components/chip";
import { DateField } from "@/components/date-field";
import {
  AmountDisplay,
  appendDigits,
  eraseDigit,
  Keypad,
} from "@/components/keypad";
import { PanelTabs, panelCorner } from "@/components/segmented";
import { SyncLabel } from "@/components/sync-label";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { BalanceSummary } from "@/features/ledger/components/balance-summary";
import {
  useAccount,
  useCategories,
  useCategoryOf,
  useSyncState,
  useTransactions,
} from "@/features/ledger/hooks";
import { monthSummary, spendingByCategory } from "@/features/ledger/selectors";
import {
  addTransaction,
  deleteTransaction,
  dismissInvite,
} from "@/features/ledger/store";
import type { Transaction } from "@/features/ledger/types";
import {
  formatDay,
  formatLongDay,
  formatShortDate,
  monthOf,
  useToday,
} from "@/lib/dates";
import { formatCompact, formatRupiah } from "@/lib/money";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

const QUICK_AMOUNTS: Record<TransactionType, number[]> = {
  expense: [10_000, 15_000, 25_000, 50_000, 100_000],
  income: [100_000, 500_000, 1_000_000, 3_000_000, 5_000_000],
};

// The home screen is the form itself: amount, category, save. Three taps.
export default function RecordScreen() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const today = useToday();
  const transactions = useTransactions();
  const categories = useCategories();
  const categoryOf = useCategoryOf();
  const account = useAccount();
  const { inviteDismissed } = useSyncState();

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // null follows today, so the form is right after midnight too.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [needsCategory, setNeedsCategory] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [saved, setSaved] = useState<Transaction | null>(null);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const noteRef = useRef<TextInputInstance>(null);
  // Where the save button sits in the page, to pin it while it is below the fold.
  const [viewport, setViewport] = useState(0);
  const [offset, setOffset] = useState(0);
  const [formY, setFormY] = useState(0);
  const [categoriesBottom, setCategoriesBottom] = useState(0);
  const [submitBar, setSubmitBar] = useState({ y: 0, height: 0 });
  const submitBottom = formY + submitBar.y + submitBar.height;
  const pinned = submitBar.height > 0 && submitBottom > offset + viewport + 1;

  const date = pickedDate ?? today;
  const isExpense = type === "expense";
  const choices = categories.filter(
    (item) => item.type === type && !item.isArchived,
  );
  const category = choices.find((item) => item.id === categoryId) ?? null;
  const accent = category?.color ?? THEME.mint;
  const todays = transactions.filter((item) => item.transactionDate === today);
  const spentInCategory =
    category && isExpense
      ? (spendingByCategory(
          monthSummary(transactions, monthOf(today)).entries,
          [category],
        )[0]?.value ?? 0)
      : 0;

  const closeKeypad = useCallback(() => setKeypadOpen(false), []);
  // The keypad floats above the tab bar, so it must not outlive this screen.
  useFocusEffect(useCallback(() => closeKeypad, [closeKeypad]));
  useEffect(() => {
    if (!keypadOpen) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      closeKeypad();
      return true;
    });
    return () => back.remove();
  }, [keypadOpen, closeKeypad]);

  // Starting the next entry replaces the "tercatat" message.
  function editAmount(change: (current: number) => number) {
    setSaved(null);
    setAmount(change);
  }

  function openKeypad() {
    noteRef.current?.blur();
    setKeypadOpen(true);
  }

  // Lifts the page just enough to keep every category above the keypad, so the
  // next tap needs no scrolling. The amount itself never leaves the screen.
  function revealForm(keypadHeight: number) {
    const visible = window.height - insets.top - keypadHeight;
    const hidden = formY + categoriesBottom + 8 - visible;
    scrollRef.current?.scrollTo({
      y: Math.max(0, Math.min(hidden, formY)),
      animated: true,
    });
  }

  function changeType(next: TransactionType) {
    if (next === type) return;
    setSaved(null);
    setType(next);
    setCategoryId(null);
    setNeedsCategory(false);
  }

  function selectCategory(id: string) {
    setSaved(null);
    setCategoryId(id);
    setNeedsCategory(false);
    closeKeypad();
  }

  function submit() {
    if (!amount) {
      openKeypad();
      return;
    }
    closeKeypad();
    if (!category) {
      setNeedsCategory(true);
      return;
    }
    setSaved(
      addTransaction({
        type,
        categoryId: category.id,
        amount,
        note,
        transactionDate: date,
      }),
    );
    setAmount(0);
    setCategoryId(null);
    setNote("");
    setPickedDate(null);
    noteRef.current?.blur();
    // Show the balance and today's total change.
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  function undo() {
    if (!saved) return;
    deleteTransaction(saved);
    setType(saved.type);
    setAmount(saved.amount);
    setCategoryId(saved.categoryId);
    setNote(saved.note);
    setPickedDate(
      saved.transactionDate === today ? null : saved.transactionDate,
    );
    setSaved(null);
  }

  const submitArea = saved ? (
    <View
      role="status"
      testID="tercatat"
      className="min-h-14 flex-row items-center gap-2 rounded-control bg-positive-soft pl-4 pr-1.5"
    >
      <Icon as={Check} size={16} />
      <Text className="flex-1 font-body-medium text-sm">
        {categoryOf(saved).name} {formatRupiah(saved.amount)} tercatat
        {saved.transactionDate === today
          ? ""
          : formatDay(saved.transactionDate, today) === "Kemarin"
            ? " untuk kemarin"
            : ` untuk ${formatShortDate(saved.transactionDate, today)}`}
      </Text>
      <Button variant="ghost" size="sm" testID="urungkan" onPress={undo}>
        <Text>Urungkan</Text>
      </Button>
    </View>
  ) : (
    <Button size="lg" testID="catat" onPress={submit}>
      <Text>
        {isExpense ? "Catat pengeluaran" : "Catat pemasukan"}
        {amount ? ` ${formatRupiah(amount)}` : ""}
      </Text>
    </Button>
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="px-6 pb-8"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={32}
        onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.y)}
      >
        <View className="min-h-10 flex-row items-center justify-between gap-3">
          <Text role="heading" className="font-display-semibold text-xl">
            {siteConfig.name}
          </Text>
          <SyncLabel />
        </View>

        <BalanceSummary
          transactions={transactions}
          today={today}
          focusId={isExpense ? categoryId : null}
        />

        <View
          className="mt-3"
          onLayout={(event) => setFormY(event.nativeEvent.layout.y)}
        >
          <PanelTabs
            label="Jenis transaksi"
            color={accent}
            value={type}
            onChange={changeType}
            options={[
              { value: "expense", label: "Pengeluaran" },
              { value: "income", label: "Pemasukan" },
            ]}
          />
          <View
            className={cn(
              "gap-3 rounded-panel px-4 pb-4 pt-3",
              panelCorner(isExpense ? "left" : "right"),
            )}
            style={{ backgroundColor: accent }}
          >
            <AmountDisplay
              question={isExpense ? "Keluar berapa?" : "Masuk berapa?"}
              amount={amount}
              active={keypadOpen}
              onPress={openKeypad}
            />
            <View className="flex-row gap-1.5">
              {QUICK_AMOUNTS[type].map((value) => (
                <Chip
                  key={value}
                  soft
                  className="flex-1"
                  label={formatCompact(value)}
                  aria-label={formatRupiah(value)}
                  testID={`cepat-${formatCompact(value)}`}
                  selected={amount === value}
                  onPress={() => {
                    editAmount(() => value);
                    closeKeypad();
                  }}
                />
              ))}
            </View>
          </View>

          <View className="mb-1 mt-3 min-h-6 flex-row items-center justify-between gap-3">
            <Text className="font-body-semibold text-sm">Kategori</Text>
            {needsCategory ? (
              <View role="alert" className="flex-row items-center gap-1">
                <Icon as={CircleAlert} size={14} className="text-destructive" />
                <Text className="font-body-medium text-sm text-destructive">
                  Pilih kategori dulu
                </Text>
              </View>
            ) : category && isExpense ? (
              <Text
                numberOfLines={1}
                className="shrink text-sm text-muted-foreground"
              >
                {category.name} bulan ini {formatRupiah(spentInCategory)}
              </Text>
            ) : null}
          </View>
          <View
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setCategoriesBottom(y + height);
            }}
          >
            <CategoryGrid
              categories={choices}
              selectedId={categoryId}
              onSelect={selectCategory}
            />
          </View>

          <View className="mt-2 flex-row gap-2">
            <DateField
              label="Tanggal transaksi"
              testID="tanggal"
              value={date}
              onChange={(value) => {
                setSaved(null);
                setPickedDate(value === today ? null : value);
              }}
            />
            <Input
              ref={noteRef}
              className="w-auto flex-1"
              aria-label="Catatan"
              testID="catatan"
              placeholder={
                isExpense ? "Catatan, mis. kopi sore" : "Catatan, mis. THR"
              }
              maxLength={MAX_NOTE_LENGTH}
              returnKeyType="done"
              value={note}
              onFocus={closeKeypad}
              onChangeText={(value) => {
                setSaved(null);
                setNote(value);
              }}
            />
          </View>

          <View
            className="py-2"
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setSubmitBar({ y, height });
            }}
            // The pinned copy below is the one on screen.
            style={{ opacity: pinned ? 0 : 1 }}
            pointerEvents={pinned ? "none" : "auto"}
            aria-hidden={pinned}
          >
            {pinned ? <View className="min-h-14" /> : submitArea}
          </View>
        </View>

        {!account && !inviteDismissed && transactions.length > 0 ? (
          <View className="mb-5 rounded-sheet border border-line bg-card px-4 pb-2 pt-3">
            <Text className="text-sm">
              Bikin akun biar catatanmu nggak hilang.
            </Text>
            <View className="-ml-3 flex-row gap-2">
              <Link href="/daftar" asChild>
                <Button variant="ghost" size="sm">
                  <Text>Buat akun</Text>
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                testID="nanti-saja"
                onPress={dismissInvite}
              >
                <Text className="font-body-medium">Nanti saja</Text>
              </Button>
            </View>
          </View>
        ) : null}

        <View className="flex-row items-baseline justify-between gap-3 pb-2 pt-2">
          <Text variant="h2">Hari ini</Text>
          <Text className="text-sm text-muted-foreground">
            {formatLongDay(today)}
          </Text>
        </View>
        {todays.length ? (
          todays.map((item) => (
            <View key={item.clientId} className="border-t border-line">
              <TransactionRow
                transaction={item}
                category={categoryOf(item)}
                waiting={Boolean(account) && item.pending}
              />
            </View>
          ))
        ) : (
          <Text className="border-t border-line py-4 text-muted-foreground">
            Belum ada catatan hari ini. Isi nominal di atas buat mulai.
          </Text>
        )}
        {transactions.length > 0 ? (
          <Link href="/riwayat" asChild>
            <Button variant="ghost" size="sm" className="-ml-3 self-start">
              <Text>Lihat semua riwayat</Text>
            </Button>
          </Link>
        ) : null}
      </ScrollView>

      {pinned ? (
        <View className="absolute inset-x-0 bottom-0 bg-background px-6 py-2">
          {submitArea}
        </View>
      ) : null}

      {keypadOpen ? (
        <Portal name="keypad">
          <Animated.View
            entering={SlideInDown.duration(220)}
            className="absolute inset-x-0 bottom-0 rounded-t-panel border-t border-line bg-muted px-3 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            onLayout={(event) => revealForm(event.nativeEvent.layout.height)}
          >
            <Keypad
              onDigits={(digits) =>
                editAmount((current) => appendDigits(current, digits))
              }
              onErase={() => editAmount(eraseDigit)}
              action={{ label: "Selesai", onPress: closeKeypad, primary: true }}
            />
          </Animated.View>
        </Portal>
      ) : null}
    </View>
  );
}
