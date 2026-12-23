import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="flex-row">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            className={cn(
              "min-h-11 flex-1 items-center justify-center rounded-control",
              selected && "bg-secondary",
            )}
          >
            <Text
              className={cn(
                "font-body-semibold text-sm text-muted-foreground",
                selected && "text-secondary-foreground",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Two tabs that grow out of the colored panel below them, like a ledger's
// index tabs. Give the panel `panelCorner(side)` so the edge lines up.
export function PanelTabs<T extends string>({
  options,
  value,
  onChange,
  color,
  label,
}: {
  options: [Option<T>, Option<T>];
  value: T;
  onChange: (value: T) => void;
  color: string;
  label: string;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="flex-row">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            className="min-h-11 flex-1 items-center justify-center rounded-t-sheet"
            style={selected ? { backgroundColor: color } : undefined}
          >
            {selected ? (
              // The inner curve where the tab meets the panel.
              <View
                pointerEvents="none"
                className="absolute bottom-0 size-5"
                style={{
                  backgroundColor: color,
                  [index === 0 ? "right" : "left"]: -20,
                }}
              >
                <View
                  className={cn(
                    "size-5 bg-background",
                    index === 0 ? "rounded-bl-sheet" : "rounded-br-sheet",
                  )}
                />
              </View>
            ) : null}
            <Text
              className={cn(
                "font-body-semibold text-sm",
                selected ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const panelCorner = (side: "left" | "right") =>
  side === "left" ? "rounded-tl-none" : "rounded-tr-none";
