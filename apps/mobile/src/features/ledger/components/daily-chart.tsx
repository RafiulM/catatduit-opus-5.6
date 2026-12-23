import { useState } from "react";
import {
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
} from "react-native";
import Svg, { Line } from "react-native-svg";
import { Text } from "@/components/ui/text";
import { dateInMonth, formatDay } from "@/lib/dates";
import { formatCompact, formatRupiah } from "@/lib/money";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { chartScale } from "../selectors";

const HEIGHT = 168;
const LABELED_DAYS = [1, 8, 15, 22, 29];

// iOS draws a dashed border on one side as a solid line, so this is an SVG.
function DashedLine({ width }: { width: number }) {
  return (
    <Svg width={width} height={2}>
      <Line
        x2={width}
        y1={1}
        y2={1}
        stroke={THEME.mutedForeground}
        strokeWidth={1.5}
        strokeDasharray={[6, 4]}
      />
    </Svg>
  );
}

// Spending per day. Drag across the bars to read a day; screen readers step
// through days with the increment and decrement gestures.
export function DailyChart({
  month,
  days,
  elapsed,
  today,
  reference,
}: {
  month: string;
  days: number[];
  // Days that have happened; later ones have no bar and cannot be picked.
  elapsed: number;
  today: string;
  reference: { label: string; value: number };
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const highest = Math.max(...days);
  const highestDay = days.indexOf(highest) + 1;
  const day = Math.min(picked ?? highestDay, elapsed);
  const { top, ticks } = chartScale(Math.max(highest, reference.value));
  const dayLabel = formatDay(dateInMonth(month, day), today);

  function pick(event: GestureResponderEvent) {
    if (!width) return;
    const next = Math.ceil((event.nativeEvent.locationX / width) * days.length);
    setPicked(Math.min(elapsed, Math.max(1, next)));
  }

  function step(event: AccessibilityActionEvent) {
    const change = event.nativeEvent.actionName === "increment" ? 1 : -1;
    setPicked(Math.min(elapsed, Math.max(1, day + change)));
  }

  return (
    <View>
      <View className="mt-2 flex-row items-baseline justify-between gap-3">
        <Text className="text-sm text-muted-foreground">
          {dayLabel}
          {day === highestDay ? ", paling boros" : ""}
        </Text>
        <Text testID="nilai-hari" className="font-body-semibold">
          {formatRupiah(days[day - 1])}
        </Text>
      </View>
      <View className="mt-4 flex-row gap-2">
        <View className="w-9" style={{ height: HEIGHT }}>
          {ticks.map((tick) => (
            <Text
              key={tick}
              className="absolute right-0 text-xs text-muted-foreground"
              style={{ bottom: (tick / top) * HEIGHT - 8 }}
            >
              {formatCompact(tick)}
            </Text>
          ))}
        </View>
        <View className="flex-1">
          <View
            role="slider"
            accessible
            aria-label="Pengeluaran per hari"
            aria-valuetext={`${dayLabel}, ${formatRupiah(days[day - 1])}`}
            accessibilityActions={[
              { name: "increment" },
              { name: "decrement" },
            ]}
            onAccessibilityAction={step}
            onStartShouldSetResponder={() => true}
            onResponderGrant={pick}
            onResponderMove={pick}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            style={{ height: HEIGHT }}
          >
            {/* Children ignore touches, so locationX is relative to the plot. */}
            <View pointerEvents="none" className="absolute inset-0">
              {ticks.map((tick) => (
                <View
                  key={tick}
                  className={cn(
                    "absolute inset-x-0 h-px bg-line",
                    tick === 0 && "bg-border",
                  )}
                  style={{ bottom: (tick / top) * HEIGHT }}
                />
              ))}
              <View className="absolute inset-0 flex-row items-end">
                {days.map((value, index) => (
                  <View key={index} className="flex-1 px-px">
                    <View
                      className={cn(
                        "rounded-t bg-primary/60",
                        index + 1 === day && "bg-foreground",
                      )}
                      style={{ height: (value / top) * HEIGHT }}
                    />
                  </View>
                ))}
              </View>
              <View
                className="absolute"
                style={{ bottom: (reference.value / top) * HEIGHT - 1 }}
              >
                <DashedLine width={width} />
              </View>
            </View>
          </View>
          <View className="mt-1.5 h-4">
            {LABELED_DAYS.filter((item) => item <= days.length).map((item) => (
              <Text
                key={item}
                className="absolute w-8 text-center text-xs text-muted-foreground"
                style={{
                  left: ((item - 0.5) / days.length) * width - 16,
                }}
              >
                {item}
              </Text>
            ))}
          </View>
        </View>
      </View>
      <View className="mt-3 flex-row items-center gap-2">
        <DashedLine width={24} />
        <Text className="text-sm text-muted-foreground">
          {reference.label} {formatRupiah(reference.value)}
        </Text>
      </View>
    </View>
  );
}
