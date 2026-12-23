import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { siteConfig } from "@starter/shared/site";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

// The frame around sign-up, sign-in, and password reset. Leaving is always one
// tap away: the app works without an account.
export function AuthScreen({
  title,
  description,
  leave = "Nanti saja",
  above,
  children,
}: {
  title: string;
  description: string;
  leave?: string | null;
  above?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        alwaysBounceVertical
        contentContainerClassName="px-6"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="min-h-14 flex-row items-center justify-between gap-3">
          <Text className="font-display-semibold text-xl">
            {siteConfig.name}
          </Text>
          {leave ? (
            <Button
              variant="ghost"
              size="sm"
              className="-mr-3"
              testID="lewati"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            >
              <Text>{leave}</Text>
            </Button>
          ) : null}
        </View>
        <View className="mb-6 mt-4 gap-2">
          {above}
          <Text role="heading" className="font-display-semibold text-title">
            {title}
          </Text>
          <Text className="text-muted-foreground">{description}</Text>
        </View>
        <View className="gap-4">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
