import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Delete } from "lucide-react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["0", "00", "000"],
];
const SPOKEN: Record<string, string> = { "00": "dua nol", "000": "tiga nol" };
const MAX_DIGITS = 9;

export function appendDigits(amount: number, digits: string) {
  const next = `${amount || ""}${digits}`;
  return next.length <= MAX_DIGITS ? Number(next) : amount;
}

export const eraseDigit = (amount: number) => Math.floor(amount / 10);

function Key({
  label,
  onPress,
  className,
  children,
  ...props
}: {
  label: string;
  onPress: () => void;
  className?: string;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      className={cn(
        "min-h-12 flex-1 items-center justify-center rounded-control border border-line bg-card active:bg-secondary",
        className,
      )}
      {...props}
    >
      {children}
    </Pressable>
  );
}

// Large number keys for typing an amount. `action` fills the lower right corner.
export function Keypad({
  onDigits,
  onErase,
  action,
}: {
  onDigits: (digits: string) => void;
  onErase: () => void;
  action: { label: string; onPress: () => void; primary?: boolean };
}) {
  return (
    <View aria-label="Papan angka" className="flex-row gap-1.5">
      <View className="flex-[3] gap-1.5">
        {ROWS.map((row) => (
          <View key={row[0]} className="flex-row gap-1.5">
            {row.map((digits) => (
              <Key
                key={digits}
                label={SPOKEN[digits] ?? digits}
                testID={`angka-${digits}`}
                onPress={() => onDigits(digits)}
              >
                <Text className="font-display text-xl">{digits}</Text>
              </Key>
            ))}
          </View>
        ))}
      </View>
      <View className="flex-1 gap-1.5">
        <Key label="Hapus satu angka" testID="hapus-angka" onPress={onErase}>
          <Icon as={Delete} size={26} />
        </Key>
        <Key
          label={action.label}
          testID="aksi-papan-angka"
          onPress={action.onPress}
          className={
            action.primary
              ? "border-primary bg-primary active:bg-primary-pressed"
              : undefined
          }
        >
          <Text
            className={cn(
              "px-1 text-center font-body-semibold text-sm",
              action.primary && "text-primary-foreground",
            )}
          >
            {action.label}
          </Text>
        </Key>
      </View>
    </View>
  );
}

// The amount above a keypad. Tapping it brings the keypad up.
export function AmountDisplay({
  question,
  amount,
  active,
  onPress,
}: {
  question: string;
  amount: number;
  active: boolean;
  onPress?: () => void;
}) {
  const text = amount
    ? String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
    : "0";
  return (
    <Pressable
      role={onPress ? "button" : undefined}
      aria-label={`${question} ${amount ? `${amount} rupiah` : "Belum diisi"}`}
      testID="nominal"
      disabled={!onPress}
      onPress={onPress}
    >
      <Text className="font-body-medium text-sm">{question}</Text>
      <View
        className={cn(
          "h-[60px] flex-row items-end gap-1.5 border-b-2 border-foreground/25",
          active && "border-foreground",
        )}
      >
        <Text className="pb-2 font-display text-heading">Rp</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={cn(
            "shrink font-display text-hero",
            !amount && "text-foreground/60",
          )}
        >
          {text}
        </Text>
        {active ? <View className="mb-2.5 h-10 w-0.5 bg-foreground" /> : null}
      </View>
    </Pressable>
  );
}
