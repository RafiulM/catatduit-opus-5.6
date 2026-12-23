import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { Text, TextClassContext } from "@/components/ui/text";
import { cn } from "@/lib/utils";

// A toggle: dark when on. `soft` sits on a colored panel.
export function Chip({
  label,
  selected,
  onPress,
  soft = false,
  children,
  className,
  "aria-label": ariaLabel,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  soft?: boolean;
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
  testID?: string;
}) {
  return (
    <TextClassContext.Provider
      value={selected ? "text-white" : "text-foreground"}
    >
      <Pressable
        role="button"
        aria-pressed={selected}
        aria-selected={selected}
        aria-label={ariaLabel ?? label}
        testID={testID}
        onPress={onPress}
        className={cn(
          "min-h-11 flex-row items-center justify-center gap-2 rounded-control px-4",
          soft
            ? "bg-white/60 px-0 active:bg-white"
            : "border border-border bg-card active:bg-muted",
          selected && "border-foreground bg-foreground active:bg-foreground",
          className,
        )}
      >
        {children}
        <Text className="font-body-semibold text-sm">{label}</Text>
      </Pressable>
    </TextClassContext.Provider>
  );
}
