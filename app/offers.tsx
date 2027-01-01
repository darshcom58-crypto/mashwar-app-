import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { AppHeader, COLORS, DemoBanner, Icon, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { VEHICLES } from "@/lib/mashwarak/domain";
import { useMashwarak } from "@/lib/mashwarak/store";
import { submitRiderCounterOffer } from "@/lib/mashwarak/supabase";

export default function OffersScreen() {
  const { currentRide, backend, acceptOffer, addCounterOffer } = useMashwarak();
  const [manualPrice, setManualPrice] = useState("");
  const visibleOffers = currentRide?.offers.filter((offer) => backend.mode === "demo" || !backend.authReady || !offer.id.startsWith("driver-")) ?? [];
  if (!currentRide) {
    return <Page><AppHeader title="عروض السائقين" /><Text style={styles.body}>لا يوجد طلب نشط الآن.</Text><PrimaryButton title="العودة للرئيسية" onPress={() => router.replace("/(tabs)" as never)} /></Page>;
  }
  const sendCounter = async (offerId: string, price: number) => {
    if (!Number.isFinite(price) || price < 10) {
      Alert.alert("السعر غير مناسب", "أدخل سعرًا لا يقل عن 10 جنيهات.");
      return;
    }
    addCounterOffer(offerId, price);
    if (currentRide.cloudRequestId) {
      const synced = await submitRiderCounterOffer(currentRide.cloudRequestId, price);
      Alert.alert(synced ? "تم إرسال عرضك المضاد" : "حُفظ العرض محلياً فقط",
        synced ? "سيصل تحديث السعر إلى السائقين المتصلين مباشرة." : "تعذر الاتصال بخدمة المزامنة؛ بقي السعر محدثاً على هذا الجهاز.");
    } else {
      Alert.alert("تم تحديث عرضك", "سيظهر السعر المضاد محلياً إلى أن تتصل خدمة Supabase.");
    }
  };
  return (
    <Page contentStyle={{ gap: 16, paddingBottom: 28 }}>
      <AppHeader title="عروض السائقين" subtitle="قارن السعر ووقت الوصول" />
      {backend.mode === "demo" || !backend.authReady ? <DemoBanner message="العروض التالية نموذجية للتجربة وليست من سائقين متصلين." /> : null}
      <View style={styles.card}>
        <View style={styles.rowBetween}><Text style={{ color: COLORS.greenDark, fontWeight: "900", fontSize: 15 }}>{currentRide.proposedPrice} ج.م</Text><Text style={{ color: COLORS.muted, fontSize: 12 }}>السعر المقترح</Text></View>
        <View style={{ height: 1, backgroundColor: COLORS.line }} />
        <View style={styles.row}><Icon name="radio-button-on" size={15} color={COLORS.greenDark} /><Text style={[styles.body, { flex: 1 }]}>{currentRide.origin}</Text></View>
        <View style={styles.row}><Icon name="location" size={16} color={COLORS.ink} /><Text style={[styles.body, { flex: 1 }]}>{currentRide.destination}</Text></View>
      </View>
      {visibleOffers.map((offer) => {
        const vehicle = VEHICLES.find((item) => item.id === offer.vehicle)?.title ?? "مركبة";
        return (
          <View key={offer.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ alignItems: "flex-end" }}><Text style={{ color: COLORS.ink, fontSize: 15, fontWeight: "800" }}>{offer.driverName}</Text><Text style={styles.muted}>{vehicle} • {offer.trips.toLocaleString("ar-EG")} رحلة</Text></View>
              <View style={{ height: 48, width: 48, borderRadius: 16, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" }}><Icon name="person" color={COLORS.greenDark} /></View>
            </View>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={{ fontSize: 12, color: COLORS.ink, fontWeight: "700" }}>{offer.rating.toFixed(1)}</Text><Icon name="star" size={15} color="#D49B16" /></View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={styles.muted}>يصل خلال {offer.etaMinutes} دقائق</Text><Icon name="time-outline" size={15} color={COLORS.muted} /></View>
              <Text style={styles.price}>{offer.price} <Text style={{ fontSize: 12, fontWeight: "700" }}>ج.م</Text></Text>
            </View>
            <PrimaryButton title="قبول السعر واختيار السائق" icon="checkmark-circle-outline" onPress={() => { acceptOffer(offer.id); router.replace("/ride" as never); }} />
            <View style={styles.row}>
            <SecondaryButton title="+10 ج" onPress={() => { void sendCounter(offer.id, offer.price + 10); }} style={{ flex: 1 }} />
            <SecondaryButton title="+20 ج" onPress={() => { void sendCounter(offer.id, offer.price + 20); }} style={{ flex: 1 }} />
            </View>
            <View style={styles.row}>
              <TextInput value={manualPrice} onChangeText={(value) => setManualPrice(value.replace(/[^0-9]/g, "").slice(0, 5))} keyboardType="number-pad" placeholder="سعر يدوي" placeholderTextColor="#98A093" style={{ minHeight: 46, flex: 1, borderRadius: 13, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.bg, paddingHorizontal: 12, textAlign: "right", color: COLORS.ink }} />
              <SecondaryButton title="إرسال عرض" onPress={() => { void sendCounter(offer.id, Number(manualPrice)); }} icon="paper-plane-outline" />
            </View>
          </View>
        );
      })}
      {visibleOffers.length === 0 ? <Text style={styles.body}>بانتظار عروض السائقين القريبين…</Text> : null}
      <SecondaryButton title="إلغاء الطلب والعودة" onPress={() => router.replace("/(tabs)" as never)} />
    </Page>
  );
}
