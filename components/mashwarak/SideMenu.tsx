import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COLORS, ThemeToggle } from "@/components/mashwarak/ui";
import { useAppTheme } from "@/lib/theme-provider";
import { useMashwarak } from "@/lib/mashwarak/store";

type MenuProps = { visible: boolean; onClose: () => void };
const ITEMS = [
  { title: "المدينة", subtitle: "القاهرة", icon: "location-outline", path: "/(tabs)" },
  { title: "سجل الطلبات", subtitle: "رحلاتك السابقة", icon: "time-outline", path: "/(tabs)/trips" },
  { title: "مندوبو التوصيل", subtitle: "طلبات التوصيل", icon: "cube-outline", path: "/(tabs)" },
  { title: "سفر", subtitle: "بين المدن", icon: "bus-outline", path: "/(tabs)" },
  { title: "الشحن", subtitle: "نقل الأغراض", icon: "archive-outline", path: "/(tabs)" },
  { title: "الإشعارات", subtitle: "تنبيهات حسابك", icon: "notifications-outline", path: "/notifications" },
  { title: "السلامة", subtitle: "رحلتك بأمان", icon: "shield-checkmark-outline", path: "/safety" },
  { title: "الإعدادات", subtitle: "تفضيلات التطبيق", icon: "settings-outline", path: "/settings" },
  { title: "الدعم", subtitle: "نحن هنا لمساعدتك", icon: "help-circle-outline", path: "/support" },
];

export function SideMenu({ visible, onClose }: MenuProps) {
  const { user } = useMashwarak();
  const { isDark } = useAppTheme();
  const s = makeStyles();
  const go = (path: string) => { onClose(); setTimeout(() => router.push(path as never), 80); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.overlay}>
        <Pressable style={s.dismiss} onPress={onClose} accessibilityLabel="إغلاق القائمة" />
        <View key={isDark ? "dark" : "light"} style={s.panel}>
          <View style={s.topRow}>
            <Pressable onPress={onClose} style={s.close}><Ionicons name="close" size={22} color={COLORS.ink} /></Pressable>
            <View style={s.profile}>
              {user?.avatarUri ? <Image source={{ uri: user.avatarUri }} style={s.avatar} /> : <View style={s.avatar}><Ionicons name="person" size={24} color={COLORS.greenDark} /></View>}
              <Text style={s.name}>{user?.name || "مستخدم مشوارك"}</Text>
              <Text style={s.city}>{user?.role === "driver" ? "حساب سائق" : "حساب راكب"} • مصر</Text>
            </View>
          </View>
          <ThemeToggle compact />
          <ScrollView contentContainerStyle={s.items}>
            {ITEMS.map((item) => <Pressable key={item.title} onPress={() => go(item.path)} style={s.item}>
              <View style={s.itemText}><Text style={s.itemTitle}>{item.title}</Text><Text style={s.itemSubtitle}>{item.subtitle}</Text></View>
              <Ionicons name={item.icon as never} size={21} color={COLORS.muted} />
            </Pressable>)}
          </ScrollView>
          <Pressable onPress={() => go("/(tabs)/profile")} style={s.accountButton}><Text style={s.accountButtonText}>حسابي وتغيير الدور</Text><Ionicons name="person-circle-outline" size={20} color={COLORS.ink} /></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles() {
  return StyleSheet.create({
    overlay: { flex: 1, flexDirection: "row", backgroundColor: "#10181099" }, dismiss: { flex: 1 },
    panel: { width: "84%", maxWidth: 350, backgroundColor: COLORS.bg, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20, borderTopLeftRadius: 26, borderBottomLeftRadius: 26, gap: 14 },
    topRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
    close: { width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
    profile: { alignItems: "flex-end", gap: 5 }, avatar: { height: 48, width: 48, borderRadius: 16, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" },
    name: { fontSize: 17, color: COLORS.ink, fontWeight: "800" }, city: { color: COLORS.muted, fontSize: 12 }, items: { gap: 2, paddingBottom: 16 },
    item: { flexDirection: "row-reverse", alignItems: "center", gap: 13, minHeight: 54, borderBottomWidth: 1, borderBottomColor: COLORS.line },
    itemText: { flex: 1, alignItems: "flex-end" }, itemTitle: { fontSize: 14, color: COLORS.ink, fontWeight: "700" }, itemSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
    accountButton: { minHeight: 49, borderRadius: 16, backgroundColor: COLORS.green, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 9 },
    accountButtonText: { color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  });
}
