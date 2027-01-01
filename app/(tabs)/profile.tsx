import { router } from "expo-router";
import React from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { AppHeader, COLORS, Icon, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { useMashwarak } from "@/lib/mashwarak/store";
import { saveUserProfile } from "@/lib/mashwarak/supabase";
import type { UserProfile } from "@/lib/mashwarak/domain";

export default function ProfileScreen() {
  const { user, backend, logout, login } = useMashwarak();
  const signOut = () => Alert.alert("تسجيل الخروج", "سيتم تسجيل الخروج والعودة إلى اختيار نوع الحساب.", [
    { text: "إلغاء", style: "cancel" },
    { text: "تسجيل الخروج", style: "destructive", onPress: () => { logout(); router.replace("/" as never); } },
  ]);
  const changeRole = (role: UserProfile["role"]) => {
    if (!user || role === user.role) return;
    if (role === "driver" && !user.avatarUri) {
      Alert.alert("صورة السائق مطلوبة", "أضف صورة شخصية قبل التغيير إلى حساب سائق.", [
        { text: "لاحقاً", style: "cancel" },
        { text: "تحديث الملف الشخصي", onPress: () => router.push({ pathname: "/", params: { edit: "1" } } as never) },
      ]);
      return;
    }
    const next = { ...user, role };
    login(next);
    void saveUserProfile(next).catch(() => undefined);
  };
  const chooseRole = () => Alert.alert("تغيير نوع الحساب", `حسابك الحالي: ${user?.role === "driver" ? "سائق" : "راكب"}. اختر النوع الجديد.`, [
    { text: "راكب", onPress: () => changeRole("rider") },
    { text: "سائق", onPress: () => changeRole("driver") },
    { text: "إلغاء", style: "cancel" },
  ]);
  return (
    <Page contentStyle={{ gap: 17, paddingBottom: 26 }}>
      <AppHeader title="حسابي" subtitle="بياناتك ودورك في مشوارك" />
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, alignItems: "flex-end", gap: 5 }}>
            <Text style={{ color: COLORS.ink, fontSize: 18, fontWeight: "800" }}>{user?.name || "مستخدم مشوارك"}</Text>
            <Text style={styles.muted}>{user?.phone || "—"}</Text>
            <Text style={{ color: COLORS.greenDark, fontWeight: "800", fontSize: 12 }}>{user?.role === "driver" ? "سائق" : "راكب"}</Text>
          </View>
          {user?.avatarUri ? <Image source={{ uri: user.avatarUri }} style={{ width: 62, height: 62, borderRadius: 21 }} /> : <View style={{ width: 58, height: 58, borderRadius: 19, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" }}><Icon name="person" size={27} color={COLORS.greenDark} /></View>}
        </View>
        <View style={styles.rowBetween}><Text style={{ color: backend.mode === "ready" ? COLORS.greenDark : COLORS.muted, fontWeight: "800", fontSize: 12 }}>{backend.mode === "ready" ? "Supabase" : "محفوظ على الجهاز"}</Text><Text style={styles.muted}>حالة المزامنة</Text></View>
      </View>
      <PrimaryButton title="تعديل بياناتي" icon="create-outline" onPress={() => router.push({ pathname: "/", params: { edit: "1" } } as never)} />
      <SecondaryButton title="تغيير نوع الحساب" icon="swap-horizontal-outline" onPress={chooseRole} />
      {[
        { title: "الإعدادات", icon: "settings-outline", path: "/settings" },
        { title: "السلامة", icon: "shield-checkmark-outline", path: "/safety" },
        { title: "الإشعارات", icon: "notifications-outline", path: "/notifications" },
        { title: "الدعم والمساعدة", icon: "help-circle-outline", path: "/support" },
      ].map((item) => <Pressable key={item.path} onPress={() => router.push(item.path as never)} style={[styles.card, styles.rowBetween, { paddingVertical: 14 }]}><Icon name="chevron-back" size={20} color={COLORS.muted} /><Text style={{ flex: 1, textAlign: "right", color: COLORS.ink, fontWeight: "700" }}>{item.title}</Text><Icon name={item.icon as never} size={20} color={COLORS.greenDark} /></Pressable>)}
      <SecondaryButton title="تسجيل الخروج" icon="log-out-outline" onPress={signOut} />
      <Text style={[styles.muted, { textAlign: "center" }]}>مشوارك • حسابك محفوظ محلياً</Text>
    </Page>
  );
}
