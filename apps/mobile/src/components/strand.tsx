import { View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { formatRupiah } from "@/lib/money";

type Part = { id: string; name: string; color: string; value: number };

// One bar, one bead per category: where the money went, at a glance. `rest` is
// what is left. Focusing a category dims the others.
export function Strand({
  parts,
  rest = 0,
  focusId,
  label,
}: {
  parts: Part[];
  rest?: number;
  focusId?: string | null;
  label?: string;
}) {
  const focused = parts.some((part) => part.id === focusId);
  return (
    <View
      role="img"
      aria-label={
        label ??
        parts
          .map((part) => `${part.name} ${formatRupiah(part.value)}`)
          .join(", ")
      }
      className="h-4 flex-row gap-0.5"
    >
      {parts.map(({ id, color, value }) => (
        <Animated.View
          key={id}
          layout={LinearTransition.duration(350)}
          className="h-4 min-w-1 rounded-full"
          style={{
            flexGrow: value,
            flexBasis: 0,
            backgroundColor: color,
            opacity: focused && id !== focusId ? 0.28 : 1,
          }}
        />
      ))}
      {rest > 0 || parts.length === 0 ? (
        <Animated.View
          layout={LinearTransition.duration(350)}
          className="h-4 rounded-full border border-border bg-card"
          style={{ flexGrow: rest || 1, flexBasis: 0 }}
        />
      ) : null}
    </View>
  );
}
