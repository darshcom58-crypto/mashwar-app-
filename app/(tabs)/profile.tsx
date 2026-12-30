import { router } from "expo-router";
import React from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { AppHeader, COLORS, Icon, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { useMashwarak } from "@/lib/mashwarak/store";

export default function ProfileScreen() {
  const { user, backend, logout, setDriverMode } = useMashwarak();
  const signOut = () => Alert.alert("تسجيل الخروج", "العودة إلى شاشة الدخول؟", [
    { text: "إلغاء", style: "cancel" },
    { text: "متابعة", style: "destructive", onPress: () => { logout(); router.replace("/" as never); } },
  ]);
  return (
    <Page contentStyle={{ gap: 17, paddingBottom: 26 }}>
      <AppHeader title="حسابي" subtitle="بياناتك وتفضيلاتك" />
      <View style={styles.card}>
        <View style={styles.rowBetween}><View style={{ alignItems: "flex-end" }}><Text style={{ color: COLORS.ink, fontSize: 18, fontWeight: "800" }}>{user?.name || "ضيف مشوارك"}</Text><Text style={styles.muted}>{user?.phone || "حساب تجربة محلي"}</Text></View><View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" }}><Icon name="person" size={26} color={COLORS.greenDark} /></View></View>
        <View style={styles.rowBetween}><Text style={{ color: COLORS.greenDark, fontWeight: "800", fontSize: 12 }}>{backend.mode === "ready" ? "Supabase" : "وضع التجربة"}</Text><Text style={styles.muted}>حالة المزامنة</Text></View>
      </View>
      <PrimaryButton title="التبديل إلى وضع السائق" icon="car-sport" onPress={() => { setDriverMode(true); router.push("/(tabs)/driver" as never); }} />
      {[
        { title: "الإعدادات", icon: "settings-outline", path: "/settings" },
        { title: "السلامة", icon: "shield-checkmark-outline", path: "/safety" },
        { title: "الإشعارات", icon: "notifications-outline", path: "/notifications" },
        { title: "الدعم والمساعدة", icon: "help-circle-outline", path: "/support" },
      ].map((item) => <Pressable key={item.path} onPress={() => router.push(item.path as never)} style={[styles.card, styles.rowBetween, { paddingVertical: 14 }]}><Icon name="chevron-back" size={20} color={COLORS.muted} /><Text style={{ flex: 1, textAlign: "right", color: COLORS.ink, fontWeight: "700" }}>{item.title}</Text><Icon name={item.icon as never} size={20} color={COLORS.greenDark} /></Pressable>)}
      <SecondaryButton title="تسجيل الخروج" icon="log-out-outline" onPress={signOut} />
      <Text style={[styles.muted, { textAlign: "center" }]}>مشوارك • النسخة التجريبية</Text>
    </Page>
  );
}
