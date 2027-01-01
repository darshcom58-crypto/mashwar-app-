import { router } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { AppHeader, COLORS, Icon, Page, SecondaryButton, ThemeToggle, styles } from "@/components/mashwarak/ui";
import { useMashwarak } from "@/lib/mashwarak/store";

export default function SettingsScreen() {
  const { backend } = useMashwarak();
  return (
    <Page contentStyle={{ gap: 17 }}>
      <AppHeader title="الإعدادات" subtitle="تفضيلات الحساب والتطبيق" />
      <ThemeToggle />
      <SecondaryButton title="تعديل بيانات الحساب أو تغيير الدور" icon="person-circle-outline" onPress={() => router.push("/(tabs)/profile" as never)} />
      <View style={styles.card}>
        <View style={styles.row}><Icon name="language-outline" color={COLORS.greenDark} /><View style={{ flex: 1 }}><Text style={{ color: COLORS.ink, textAlign: "right", fontWeight: "800" }}>لغة التطبيق</Text><Text style={styles.muted}>العربية — اتجاه العرض من اليمين إلى اليسار.</Text></View></View>
        <View style={styles.row}><Icon name="location-outline" color={COLORS.greenDark} /><View style={{ flex: 1 }}><Text style={{ color: COLORS.ink, textAlign: "right", fontWeight: "800" }}>الموقع</Text><Text style={styles.muted}>يُطلب إذن الموقع عند اختيار «استخدم موقعي الحالي» فقط.</Text></View></View>
        <View style={styles.row}><Icon name="sync-outline" color={COLORS.greenDark} /><View style={{ flex: 1 }}><Text style={{ color: COLORS.ink, textAlign: "right", fontWeight: "800" }}>المزامنة</Text><Text style={styles.muted}>{backend.mode === "ready" ? backend.message : "تعذر الاتصال الآن؛ سيبقى ملفك محفوظاً محلياً."}</Text></View></View>
      </View>
    </Page>
  );
}
