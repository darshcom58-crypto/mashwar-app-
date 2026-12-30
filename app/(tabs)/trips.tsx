import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { AppHeader, COLORS, Icon, Page, PrimaryButton, SectionTitle, styles } from "@/components/mashwarak/ui";
import { STATUS_LABELS } from "@/lib/mashwarak/domain";
import { useMashwarak } from "@/lib/mashwarak/store";

export default function TripsScreen() {
  const { currentRide, history } = useMashwarak();
  const rides = [...(currentRide ? [currentRide] : []), ...history];
  return (
    <Page contentStyle={{ gap: 17, paddingBottom: 26 }}>
      <AppHeader title="رحلاتي" subtitle="طلباتك السابقة والحالية" />
      {currentRide && !["completed", "cancelled"].includes(currentRide.status) ? <PrimaryButton title="متابعة الرحلة الحالية" icon="navigate" onPress={() => router.push("/ride" as never)} /> : null}
      <SectionTitle title="السجل" />
      {rides.length === 0 ? (
        <View style={[styles.card, { alignItems: "center", paddingVertical: 28 }]}><Icon name="receipt-outline" size={34} color={COLORS.muted} /><Text style={{ color: COLORS.ink, fontSize: 15, fontWeight: "800" }}>لا توجد رحلات بعد</Text><Text style={[styles.muted, { textAlign: "center" }]}>ستظهر طلباتك هنا بعد بدء استخدام مشوارك.</Text><PrimaryButton title="اطلب أول مشوار" onPress={() => router.replace("/(tabs)" as never)} /></View>
      ) : rides.map((ride) => (
        <Pressable key={ride.id} onPress={() => router.push("/ride" as never)} style={styles.card}>
          <View style={styles.rowBetween}><Text style={{ color: COLORS.greenDark, fontWeight: "900", fontSize: 17 }}>{ride.proposedPrice} ج.م</Text><View style={styles.tag}><Text style={styles.tagText}>{STATUS_LABELS[ride.status]}</Text></View></View>
          <View style={styles.row}><Icon name="radio-button-on" size={15} color={COLORS.greenDark} /><Text style={[styles.body, { flex: 1 }]}>{ride.origin}</Text></View>
          <View style={styles.row}><Icon name="location" size={16} color={COLORS.ink} /><Text style={[styles.body, { flex: 1 }]}>{ride.destination}</Text></View>
          <Text style={[styles.muted, { textAlign: "right" }]}>{new Date(ride.createdAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</Text>
        </Pressable>
      ))}
    </Page>
  );
}
