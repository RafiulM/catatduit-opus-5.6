import { Stack } from "expo-router";

// Lets a deep link to /batas and friends still go back to the settings list.
export const unstable_settings = { anchor: "index" };

export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
