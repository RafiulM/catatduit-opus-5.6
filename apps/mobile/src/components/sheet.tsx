import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

// A panel from the bottom edge. Tapping the dimmed area or the system back
// gesture closes it.
export function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          aria-label={`Tutup ${label}`}
          onPress={onClose}
          className="absolute inset-0 bg-foreground/45"
        />
        <Animated.View
          entering={SlideInDown.duration(280)}
          aria-modal
          aria-label={label}
          className="rounded-t-panel bg-background"
          style={{ maxHeight: "92%" }}
        >
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{
              paddingBottom: Math.max(insets.bottom, 24),
            }}
            contentContainerClassName="gap-4 px-6 pt-6"
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetHeader({
  title,
  action = "Batal",
  onAction,
}: {
  title: string;
  action?: string;
  onAction: () => void;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text variant="h2" className="shrink">
        {title}
      </Text>
      <Button variant="ghost" size="sm" className="-mr-3" onPress={onAction}>
        <Text>{action}</Text>
      </Button>
    </View>
  );
}
