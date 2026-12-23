import {
  Baby,
  Banknote,
  Bike,
  BookOpen,
  Coffee,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  Hammer,
  HandHeart,
  HeartPulse,
  House,
  PawPrint,
  Plane,
  Popcorn,
  ReceiptText,
  Shapes,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Store,
  Utensils,
  Wifi,
  type LucideIcon,
} from "lucide-react-native";
import { View } from "react-native";
import type { CategoryIcon as IconName } from "@starter/shared/categories";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const ICONS: Record<IconName, LucideIcon> = {
  utensils: Utensils,
  bike: Bike,
  "shopping-basket": ShoppingBasket,
  "receipt-text": ReceiptText,
  popcorn: Popcorn,
  "heart-pulse": HeartPulse,
  house: House,
  shapes: Shapes,
  banknote: Banknote,
  sparkles: Sparkles,
  gift: Gift,
  "paw-print": PawPrint,
  baby: Baby,
  "graduation-cap": GraduationCap,
  "hand-heart": HandHeart,
  coffee: Coffee,
  fuel: Fuel,
  wifi: Wifi,
  shirt: Shirt,
  dumbbell: Dumbbell,
  plane: Plane,
  "book-open": BookOpen,
  "gamepad-2": Gamepad2,
  hammer: Hammer,
  sprout: Sprout,
  store: Store,
};

export function CategoryGlyph({
  icon,
  size = 20,
}: {
  icon: IconName;
  size?: number;
}) {
  return <Icon as={ICONS[icon]} size={size} className="text-foreground" />;
}

// The round, colored badge that identifies a category everywhere.
export function CategoryBadge({
  category,
  color,
  className,
}: {
  category: { icon: IconName; color: string };
  color?: string;
  className?: string;
}) {
  return (
    <View
      className={cn(
        "size-10 items-center justify-center rounded-full",
        className,
      )}
      style={{ backgroundColor: color ?? category.color }}
    >
      <CategoryGlyph icon={category.icon} />
    </View>
  );
}
