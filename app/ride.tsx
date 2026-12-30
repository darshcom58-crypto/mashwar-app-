import { router } from "expo-router";
import React from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { MapPanel } from "@/components/mashwarak/MapPanel";
import { AppHeader, COLORS, DemoBanner, Icon, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { STATUS_LABELS, type RideStatus } from "@/lib/mashwarak/domain";
import { useMashwarak } from "@/lib/mashwarak/store";

const STEPS: RideStatus[] = ["searching", "driver_en_route", "driver_arrived", "in_progress", "completed"];
const NEXT_LABEL: Partial<Record<RideStatus, string>> = {
  driver_en_route: "تأكيد وصول السائق",
  driver_arrived: "بدء الرحلة",
  in_progress: "إنهاء الرحلة",
};

export default function RideScreen() {
  const { currentRide, backend, advanceRide, cancelRide, rateRide } = useMashwarak();
  if (!currentRide) {
    return <Page><AppHeader title="تفاصيل الرحلة" /><Text style={styles.body}>لا توجد رحلة نشطة.</Text><PrimaryButton title="طلب مشوار" onPress={() => router.replace("/(tabs)" as never)} /></Page>;
  }
  const statusIndex = STEPS.indexOf(currentRide.status);
  const cancel = () => Alert.alert("إلغاء الرحلة؟", "هل تريد إلغاء هذا الطلب؟", [
    { text: "العودة", style: "cancel" },
    { text: "إلغاء الرحلة", style: "destructive", onPress: () => cancelRide() },
  ]);
  return (
    <Page contentStyle={{ gap: 16, paddingBottom: 26 }}>
      <AppHeader title="رحلتك" subtitle={STATUS_LABELS[currentRide.status]} />
      {backend.mode === "demo" ? <DemoBanner message="التتبع هنا توضيحي. لا يوجد سائق حقيقي متصل بهذه الرحلة." /> : null}
      <MapPanel />
      <View style={styles.card}>
        <View style={styles.rowBetween}><View style={styles.row}><Icon name="star" size={16} color="#D49B16" /><Text style={{ fontWeight: "800", color: COLORS.ink }}>{currentRide.acceptedOffer?.rating.toFixed(1) ?? "5.0"}</Text></View><View style={{ alignItems: "flex-end" }}><Text style={{ fontWeight: "800", color: COLORS.ink, fontSize: 16 }}>{currentRide.acceptedOffer?.driverName ?? "بانتظار السائق"}</Text><Text style={styles.muted}>{currentRide.acceptedOffer ? "السائق المتفق معه" : "سيظهر السائق بعد قبول عرض"}</Text></View></View>
        <View style={{ height: 1, backgroundColor: COLORS.line }} />
        <View style={styles.row}><Icon name="radio-button-on" size={15} color={COLORS.greenDark} /><Text style={[styles.body, { flex: 1 }]}>{currentRide.origin}</Text></View>
        <View style={styles.row}><Icon name="location" size={16} color={COLORS.ink} /><Text style={[styles.body, { flex: 1 }]}>{currentRide.destination}</Text></View>
        <View style={styles.rowBetween}><Text style={{ color: COLORS.greenDark, fontSize: 20, fontWeight: "900" }}>{currentRide.proposedPrice} ج.م</Text><Text style={styles.muted}>الأجرة المتفق عليها</Text></View>
      </View>
      <View style={styles.card}>
        <Text style={{ color: COLORS.ink, fontSize: 16, fontWeight: "800", textAlign: "right" }}>حالة الرحلة</Text>
        {STEPS.map((step, index) => {
          const done = index <= statusIndex;
          const current = step === currentRide.status;
          return <View key={step} style={styles.row}><View style={{ width: 25, alignItems: "center" }}><View style={{ width: 17, height: 17, borderRadius: 9, borderWidth: 2, borderColor: done ? COLORS.greenDark : COLORS.line, backgroundColor: done ? COLORS.green : COLORS.white }} /></View><Text style={{ flex: 1, textAlign: "right", fontSize: 13, fontWeight: current ? "800" : "600", color: current ? COLORS.ink : done ? COLORS.greenDark : COLORS.muted }}>{STATUS_LABELS[step]}</Text>{current ? <Icon name="ellipse" size={7} color={COLORS.greenDark} /> : <View style={{ width: 7 }} />}</View>;
        })}
        {currentRide.status === "cancelled" ? <Text style={{ color: COLORS.danger, textAlign: "right", fontWeight: "700" }}>تم إلغاء الطلب.</Text> : null}
      </View>
      {currentRide.status === "completed" ? (
        <View style={styles.card}>
          <Text style={{ color: COLORS.ink, fontSize: 16, fontWeight: "800", textAlign: "right" }}>كيف كانت رحلتك؟</Text>
          <View style={[styles.row, { justifyContent: "center" }]}>
            {[1, 2, 3, 4, 5].map((value) => <Pressable key={value} onPress={() => rateRide(value)} accessibilityLabel={`تقييم ${value} من 5`}><Icon name={value <= (currentRide.rating ?? 0) ? "star" : "star-outline"} size={31} color="#D49B16" /></Pressable>)}
          </View>
          <Text style={styles.muted}>{currentRide.rating ? `شكرًا، سجّلنا تقييمك ${currentRide.rating}/5` : "اختر عدد النجوم"}</Text>
        </View>
      ) : null}
      {NEXT_LABEL[currentRide.status] ? <PrimaryButton title={NEXT_LABEL[currentRide.status] as string} icon="arrow-forward-circle-outline" onPress={advanceRide} /> : null}
      {["searching", "driver_en_route", "driver_arrived"].includes(currentRide.status) ? <SecondaryButton title="إلغاء الرحلة" icon="close-circle-outline" onPress={cancel} /> : null}
      {currentRide.status === "cancelled" || currentRide.status === "completed" ? <PrimaryButton title="العودة إلى الرئيسية" onPress={() => router.replace("/(tabs)" as never)} /> : null}
    </Page>
  );
}
