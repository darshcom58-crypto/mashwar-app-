import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HapticTab } from "@/components/haptic-tab";
import { COLORS } from "@/components/mashwarak/ui";
import { useAppTheme } from "@/lib/theme-provider";
import { useMashwarak } from "@/lib/mashwarak/store";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  useAppTheme();
  const { user } = useMashwarak();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 8);
  if (!user) return <Redirect href="/" />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarButton: HapticTab,
      tabBarActiveTintColor: COLORS.green,
      tabBarInactiveTintColor: COLORS.muted,
      tabBarLabelStyle: { fontSize: 10, fontWeight: "700", marginTop: 2 },
      tabBarStyle: { height: 58 + bottomPadding, paddingTop: 6, paddingBottom: bottomPadding, backgroundColor: COLORS.white, borderTopColor: COLORS.line, borderTopWidth: 1 },
    }}>
      <Tabs.Screen name="profile" options={{ title: "حسابي", tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="trips" options={{ title: user?.role === "driver" ? "رحلاتي" : "رحلاتي", tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="driver" options={{ href: null }} />
      <Tabs.Screen name="index" options={{ title: user?.role === "driver" ? "الطلبات" : "الرئيسية", tabBarIcon: ({ color, size }) => <Ionicons name={user?.role === "driver" ? "car-sport-outline" : "home-outline"} size={size} color={color as string} /> }} />
    </Tabs>
  );
}
