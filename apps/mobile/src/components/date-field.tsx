import { useState } from "react";
import { Platform, Pressable } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { CalendarDays } from "lucide-react-native";
import { Sheet, SheetHeader } from "@/components/sheet";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatDay, fromDateKey, toDateKey, useToday } from "@/lib/dates";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

// A calendar day, never in the future.
export function DateField({
  label,
  value,
  onChange,
  className,
  testID,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = useToday();
  const maximumDate = fromDateKey(today);

  function show() {
    if (Platform.OS === "ios") {
      setOpen(true);
      return;
    }
    DateTimePickerAndroid.open({
      value: fromDateKey(value),
      maximumDate,
      mode: "date",
      onValueChange: (_event, date) => onChange(toDateKey(date)),
    });
  }

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${label}: ${formatDay(value, today)}`}
        testID={testID}
        onPress={show}
        className={cn(
          "min-h-12 flex-row items-center gap-1.5 rounded-control border border-border bg-card px-3 active:bg-muted",
          className,
        )}
      >
        <Icon as={CalendarDays} size={16} />
        <Text numberOfLines={1} className="shrink font-body-medium text-sm">
          {formatDay(value, today)}
        </Text>
      </Pressable>
      {Platform.OS === "ios" ? (
        <Sheet open={open} onClose={() => setOpen(false)} label={label}>
          <SheetHeader
            title={label}
            action="Selesai"
            onAction={() => setOpen(false)}
          />
          <DateTimePicker
            value={fromDateKey(value)}
            maximumDate={maximumDate}
            mode="date"
            display="inline"
            locale="id-ID"
            themeVariant="light"
            accentColor={THEME.primary}
            style={{ alignSelf: "center" }}
            onValueChange={(_event, date) => onChange(toDateKey(date))}
          />
        </Sheet>
      ) : null}
    </>
  );
}
