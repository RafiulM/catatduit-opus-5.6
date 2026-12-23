import "@/global.css";

import { useEffect } from "react";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { PortalHost } from "@rn-primitives/portal";
import { useFonts } from "expo-font";
import { SplashScreen, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import CalSansMedium from "../../assets/fonts/CalSansUI-Medium.ttf";
import CalSansSemiBold from "../../assets/fonts/CalSansUI-SemiBold.ttf";
import { useSyncEngine } from "@/features/ledger/sync";
import { NAV_THEME } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

// Expo Go follows the phone's appearance; the design has only a light one.
colorScheme.set("light");

// No screen needs an account: the app records on the phone first. Signing in
// adds a copy on the server (features/ledger/sync.ts), and every API route
// checks the session itself.
export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    "CalSansUI-Medium": CalSansMedium,
    "CalSansUI-SemiBold": CalSansSemiBold,
  });
  useSyncEngine();

  const ready = loaded || error;
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  if (!ready) return null;

  return (
    <ThemeProvider value={NAV_THEME}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="daftar" />
        <Stack.Screen name="masuk" />
        <Stack.Screen name="lupa" />
      </Stack>
      <PortalHost />
    </ThemeProvider>
  );
}
