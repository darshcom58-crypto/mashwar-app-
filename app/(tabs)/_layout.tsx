import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HapticTab } from "@/components/haptic-tab";
import { COLORS } from "@/components/mashwarak/ui";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 8);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarButton: HapticTab,
      tabBarActiveTintColor: COLORS.greenDark,
      tabBarInactiveTintColor: COLORS.muted,
      tabBarLabelStyle: { fontSize: 10, fontWeight: "700", marginTop: 2 },
      tabBarStyle: { height: 58 + bottomPadding, paddingTop: 6, paddingBottom: bottomPadding, backgroundColor: COLORS.white, borderTopColor: COLORS.line, borderTopWidth: 1 },
    }}>
      <Tabs.Screen name="profile" options={{ title: "حسابي", tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="driver" options={{ title: "السائق", tabBarIcon: ({ color, size }) => <Ionicons name="car-sport-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="trips" options={{ title: "رحلاتي", tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color as string} /> }} />
    </Tabs>
  );
}
