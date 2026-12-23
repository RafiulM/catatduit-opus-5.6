import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { X } from "lucide-react-native";
import { MAX_NOTE_LENGTH } from "@starter/shared/validators/sync";
import { CategoryGlyph } from "@/components/category-icon";
import { CategoryGrid } from "@/components/category-grid";
import { DateField } from "@/components/date-field";
import { FieldError } from "@/components/form-field";
import { Segmented } from "@/components/segmented";
import { Sheet, SheetHeader } from "@/components/sheet";
import { signedRupiah } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { formatDay, formatTime, useToday } from "@/lib/dates";
import { formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useAccount, useCategories, useCategoryOf } from "../hooks";
import { deleteTransaction, updateTransaction } from "../store";
import type { Transaction } from "../types";

type OnChanged = (message: string, previous: Transaction) => void;

// One entry: its details, an edit form, and a delete confirmation.
export function TransactionSheet({
  transaction,
  onClose,
  onChanged,
}: {
  transaction: Transaction | null;
  onClose: () => void;
  onChanged: OnChanged;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  if (!transaction) return null;
  return (
    <Sheet
      open
      onClose={onClose}
      label={mode === "edit" ? "Edit catatan" : "Detail catatan"}
    >
      {mode === "edit" ? (
        <EditForm
          transaction={transaction}
          onCancel={() => setMode("view")}
          onChanged={onChanged}
        />
      ) : (
        <Details
          transaction={transaction}
          confirming={mode === "delete"}
          onMode={setMode}
          onClose={onClose}
          onChanged={onChanged}
        />
      )}
    </Sheet>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View className="flex-row justify-between gap-4 border-b border-line py-3">
      <Text className="text-muted-foreground">{label}</Text>
      <Text className="shrink text-right font-body-medium">{children}</Text>
    </View>
  );
}

function Details({
  transaction,
  confirming,
  onMode,
  onClose,
  onChanged,
}: {
  transaction: Transaction;
  confirming: boolean;
  onMode: (mode: "view" | "edit" | "delete") => void;
  onClose: () => void;
  onChanged: OnChanged;
}) {
  const account = useAccount();
  const today = useToday();
  const category = useCategoryOf()(transaction);
  const name = transaction.note || category.name;

  return (
    <>
      <View
        className="flex-row items-start rounded-panel p-4"
        style={{ backgroundColor: category.color }}
      >
        <View className="flex-1">
          <View className="min-h-11 flex-row items-center gap-2">
            <CategoryGlyph icon={category.icon} size={16} />
            <Text className="font-body-medium text-sm">{category.name}</Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-display text-title"
          >
            {signedRupiah(transaction)}
          </Text>
        </View>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full bg-white/60"
          aria-label="Tutup"
          onPress={onClose}
        >
          <Icon as={X} size={18} className="text-foreground" />
        </Button>
      </View>
      {confirming ? (
        <View role="alert" className="gap-2">
          <Text variant="h2">Hapus catatan ini?</Text>
          <Text className="pb-2 text-muted-foreground">
            {name} hilang dari riwayat, grafik, dan rekap.
          </Text>
          <View className="flex-row gap-2">
            <Button
              variant="ghost"
              size="lg"
              className="flex-1"
              onPress={() => onMode("view")}
            >
              <Text>Batal</Text>
            </Button>
            <Button
              variant="destructive"
              size="lg"
              className="flex-1"
              testID="konfirmasi-hapus"
              onPress={() => {
                deleteTransaction(transaction);
                onChanged(`${name} dihapus`, transaction);
              }}
            >
              <Text>Ya, hapus</Text>
            </Button>
          </View>
        </View>
      ) : (
        <>
          <View>
            <DetailRow label="Catatan">
              {transaction.note || "Tanpa catatan"}
            </DetailRow>
            <DetailRow label="Tanggal">
              {formatDay(transaction.transactionDate, today)}
            </DetailRow>
            <DetailRow label="Dicatat jam">
              {formatTime(transaction.createdAt)}
            </DetailRow>
            <DetailRow label="Status">
              {!account
                ? "Tersimpan di ponsel"
                : transaction.pending
                  ? "Menunggu terkirim"
                  : "Tersimpan di server"}
            </DetailRow>
          </View>
          <View className="flex-row gap-2">
            <Button
              variant="destructive-ghost"
              size="lg"
              className="flex-1"
              testID="hapus-catatan"
              onPress={() => onMode("delete")}
            >
              <Text>Hapus</Text>
            </Button>
            <Button
              size="lg"
              className="flex-1"
              testID="edit-catatan"
              onPress={() => onMode("edit")}
            >
              <Text>Edit</Text>
            </Button>
          </View>
        </>
      )}
    </>
  );
}

function EditForm({
  transaction,
  onCancel,
  onChanged,
}: {
  transaction: Transaction;
  onCancel: () => void;
  onChanged: OnChanged;
}) {
  const categories = useCategories();
  const [type, setType] = useState(transaction.type);
  const [amount, setAmount] = useState(transaction.amount);
  const [categoryId, setCategoryId] = useState<string | null>(
    transaction.categoryId,
  );
  const [date, setDate] = useState(transaction.transactionDate);
  const [note, setNote] = useState(transaction.note);
  const [showErrors, setShowErrors] = useState(false);
  // An archived category stays available for the entry that already uses it.
  const choices = categories.filter(
    (item) =>
      item.type === type &&
      (!item.isArchived || item.id === transaction.categoryId),
  );

  function save() {
    if (!amount || !categoryId) {
      setShowErrors(true);
      return;
    }
    updateTransaction(transaction, {
      type,
      amount,
      categoryId,
      note,
      transactionDate: date,
    });
    onChanged("Perubahan disimpan", transaction);
  }

  return (
    <>
      <SheetHeader title="Edit catatan" onAction={onCancel} />
      <Segmented
        label="Jenis transaksi"
        value={type}
        onChange={(next) => {
          if (next === type) return;
          setType(next);
          setCategoryId(null);
        }}
        options={[
          { value: "expense", label: "Pengeluaran" },
          { value: "income", label: "Pemasukan" },
        ]}
      />
      <View className="gap-1.5">
        <Text variant="h4">Nominal</Text>
        <View className="justify-center">
          <Input
            aria-label="Nominal"
            testID="edit-nominal"
            className={cn(
              "h-16 pl-14 font-display text-heading leading-8",
              showErrors && !amount && "border-destructive",
            )}
            keyboardType="number-pad"
            placeholder="0"
            value={amount ? formatNumber(amount) : ""}
            onChangeText={(text) =>
              setAmount(Number(text.replace(/\D/g, "").slice(0, 9)))
            }
          />
          <View className="absolute left-3" pointerEvents="none">
            <Text className="font-display text-heading">Rp</Text>
          </View>
        </View>
        {showErrors && !amount ? (
          <FieldError>Isi nominalnya dulu</FieldError>
        ) : null}
      </View>
      <View className="gap-1.5">
        <Text variant="h4">Kategori</Text>
        <CategoryGrid
          categories={choices}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />
        {showErrors && !categoryId ? (
          <FieldError>Pilih kategori dulu</FieldError>
        ) : null}
      </View>
      <View className="flex-row gap-2">
        <DateField label="Tanggal transaksi" value={date} onChange={setDate} />
        <Input
          className="w-auto flex-1"
          aria-label="Catatan"
          testID="edit-isi-catatan"
          placeholder="Catatan"
          maxLength={MAX_NOTE_LENGTH}
          returnKeyType="done"
          value={note}
          onChangeText={setNote}
        />
      </View>
      <Button size="lg" testID="simpan-edit" onPress={save}>
        <Text>Simpan perubahan</Text>
      </Button>
    </>
  );
}
