import { Pressable, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import {
  ChartPie,
  List,
  PencilLine,
  Settings2,
  type LucideIcon,
} from "lucide-react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: "Catat", icon: PencilLine },
  riwayat: { label: "Riwayat", icon: List },
  analisis: { label: "Analisis", icon: ChartPie },
  pengaturan: { label: "Pengaturan", icon: Settings2 },
};

export function TabBar({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  return (
    <View
      role="tablist"
      className="flex-row border-t border-line bg-card px-2"
      style={{ paddingBottom: insets.bottom }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            role="tab"
            aria-selected={focused}
            aria-label={tab.label}
            testID={`tab-${tab.label.toLowerCase()}`}
            className="min-h-[58px] flex-1 items-center justify-center gap-0.5"
            onPress={() => {
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          >
            <View
              className={cn(
                "h-8 w-14 items-center justify-center rounded-full",
                focused && "bg-secondary",
              )}
            >
              <Icon
                as={tab.icon}
                size={20}
                className={focused ? "text-primary" : "text-muted-foreground"}
              />
            </View>
            <Text
              className={cn(
                "text-xs",
                focused
                  ? "font-body-semibold text-primary"
                  : "font-body-medium text-muted-foreground",
              )}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
