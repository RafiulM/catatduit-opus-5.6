import { Pressable, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { CategoryGlyph } from "@/components/category-icon";
import { Text } from "@/components/ui/text";
import { formatCompact } from "@/lib/money";
import type { Share } from "../selectors";

const SIZE = 208;
const RADIUS = 80;
const THICKNESS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 2;

// Spending per category. The colors are too close for some eyes to tell apart,
// so slices carry icons and the list below names every one.
export function Donut({
  parts,
  selectedId,
  onSelect,
}: {
  parts: Share[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const total = parts.reduce((sum, item) => sum + item.value, 0);
  const slices = parts.map((item, index) => {
    const before = parts
      .slice(0, index)
      .reduce((sum, previous) => sum + previous.value, 0);
    return { ...item, share: item.value / total, start: before / total };
  });
  const selected = slices.find((item) => item.id === selectedId);

  function selectAt(x: number, y: number) {
    const [dx, dy] = [x - SIZE / 2, y - SIZE / 2];
    const distance = Math.hypot(dx, dy);
    if (distance < RADIUS - THICKNESS / 2 || distance > SIZE / 2) {
      onSelect(null);
      return;
    }
    // Slices start at twelve o'clock and run clockwise.
    const turn = (Math.atan2(dy, dx) / (2 * Math.PI) + 1.25) % 1;
    const hit = slices.find((item) => turn < item.start + item.share);
    onSelect(hit && hit.id !== selectedId ? hit.id : null);
  }

  return (
    <Pressable
      role="img"
      aria-label={`Grafik donat: ${slices
        .map((item) => `${item.name} ${Math.round(item.share * 100)}%`)
        .join(", ")}`}
      onPress={({ nativeEvent }) =>
        selectAt(nativeEvent.locationX, nativeEvent.locationY)
      }
      className="self-center"
      style={{ width: SIZE, height: SIZE }}
    >
      <View pointerEvents="none">
        <Svg width={SIZE} height={SIZE}>
          <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
            {slices.map((item) => (
              <Circle
                key={item.id}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={item.color}
                strokeWidth={THICKNESS}
                strokeDasharray={[
                  Math.max(
                    1,
                    item.share * LENGTH - (slices.length > 1 ? GAP : 0),
                  ),
                  LENGTH,
                ]}
                strokeDashoffset={-item.start * LENGTH}
                opacity={selected && selected.id !== item.id ? 0.3 : 1}
              />
            ))}
          </G>
        </Svg>
        {slices
          .filter((item) => item.share >= 0.08)
          .map((item) => {
            const angle =
              (item.start + item.share / 2) * 2 * Math.PI - Math.PI / 2;
            return (
              <View
                key={item.id}
                className="absolute"
                style={{
                  left: SIZE / 2 + RADIUS * Math.cos(angle) - 10,
                  top: SIZE / 2 + RADIUS * Math.sin(angle) - 10,
                }}
              >
                <CategoryGlyph icon={item.icon} />
              </View>
            );
          })}
        <View className="absolute inset-11 items-center justify-center">
          <Text numberOfLines={1} className="text-xs text-muted-foreground">
            {selected?.name ?? "Total keluar"}
          </Text>
          <Text className="font-display-semibold text-heading">
            {selected
              ? `${Math.round(selected.share * 100)}%`
              : formatCompact(total)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
