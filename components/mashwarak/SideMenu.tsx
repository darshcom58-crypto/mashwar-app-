import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COLORS } from "@/components/mashwarak/ui";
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
  const { user, driverMode, setDriverMode } = useMashwarak();
  const go = (path: string) => {
    onClose();
    setTimeout(() => router.push(path as never), 80);
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.dismiss} onPress={onClose} accessibilityLabel="إغلاق القائمة" />
        <View style={styles.panel}>
          <View style={styles.topRow}>
            <Pressable onPress={onClose} style={styles.close}><Ionicons name="close" size={22} color={COLORS.ink} /></Pressable>
            <View style={styles.profile}>
              <View style={styles.avatar}><Ionicons name="person" size={24} color={COLORS.greenDark} /></View>
              <Text style={styles.name}>{user?.name || "ضيف مشوارك"}</Text>
              <Text style={styles.city}>القاهرة • مصر</Text>
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.items}>
            {ITEMS.map((item) => (
              <Pressable key={item.title} onPress={() => go(item.path)} style={styles.item}>
                <View style={styles.itemText}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemSubtitle}>{item.subtitle}</Text></View>
                <Ionicons name={item.icon as never} size={21} color={COLORS.muted} />
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={() => { setDriverMode(!driverMode); onClose(); setTimeout(() => router.push("/(tabs)/driver" as never), 80); }} style={styles.driverButton}>
            <Text style={styles.driverButtonText}>{driverMode ? "العودة إلى وضع الراكب" : "التبديل إلى وضع السائق"}</Text>
            <Ionicons name="car-sport" size={20} color={COLORS.ink} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: "row", backgroundColor: "#10181077" },
  dismiss: { flex: 1 },
  panel: { width: "84%", maxWidth: 350, backgroundColor: COLORS.bg, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20, borderTopLeftRadius: 26, borderBottomLeftRadius: 26 },
  topRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 22 },
  close: { width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  profile: { alignItems: "flex-end", gap: 5 },
  avatar: { height: 48, width: 48, borderRadius: 16, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 17, color: COLORS.ink, fontWeight: "800" },
  city: { color: COLORS.muted, fontSize: 12 },
  items: { gap: 2, paddingBottom: 16 },
  item: { flexDirection: "row-reverse", alignItems: "center", gap: 13, minHeight: 57, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  itemText: { flex: 1, alignItems: "flex-end" },
  itemTitle: { fontSize: 14, color: COLORS.ink, fontWeight: "700" },
  itemSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  driverButton: { minHeight: 52, borderRadius: 16, backgroundColor: COLORS.green, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 12 },
  driverButtonText: { color: COLORS.ink, fontSize: 14, fontWeight: "800" },
});
