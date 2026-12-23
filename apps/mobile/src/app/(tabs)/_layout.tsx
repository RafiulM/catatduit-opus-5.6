import { Tabs } from "expo-router/js-tabs";
import { TabBar } from "@/components/tab-bar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Catat" }} />
      <Tabs.Screen name="riwayat" options={{ title: "Riwayat" }} />
      <Tabs.Screen name="analisis" options={{ title: "Analisis" }} />
      <Tabs.Screen name="pengaturan" options={{ title: "Pengaturan" }} />
    </Tabs>
  );
}
