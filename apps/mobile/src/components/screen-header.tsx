import type { ReactNode } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

export function ScreenHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <View className="min-h-14 flex-row items-center justify-between gap-3">
      <Text variant="h1">{title}</Text>
      {children}
    </View>
  );
}

// For screens one level below a tab.
export function BackHeader({ title, back }: { title: string; back: string }) {
  const router = useRouter();
  return (
    <View className="items-start">
      <Button
        variant="ghost"
        className="-ml-2 gap-1 pl-1 pr-3"
        testID="kembali"
        aria-label={`Kembali ke ${back}`}
        onPress={() => router.back()}
      >
        <Icon as={ChevronLeft} size={20} />
        <Text>{back}</Text>
      </Button>
      <Text variant="h1">{title}</Text>
    </View>
  );
}
