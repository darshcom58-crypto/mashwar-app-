import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Switch, Text, TextInput, View } from "react-native";
import { AppHeader, Chip, COLORS, DemoBanner, Icon, Page, PrimaryButton, SectionTitle, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { VEHICLES } from "@/lib/mashwarak/domain";
import { useMashwarak } from "@/lib/mashwarak/store";
import { acceptCloudRideRequest, fetchOpenRideRequests, submitDriverOffer, subscribeToOpenRideRequests, type CloudRideRequest } from "@/lib/mashwarak/supabase";

export default function DriverScreen() {
  const { user, driverVehicle, driverOnline, currentRide, history, backend, setDriverOnline, setDriverVehicle, sendDriverCounterOffer, acceptDriverRequest, activateCloudRideAsDriver } = useMashwarak();
  const [manualPrice, setManualPrice] = useState("");
  const [offerSent, setOfferSent] = useState(false);
  const [remoteRequests, setRemoteRequests] = useState<CloudRideRequest[]>([]);
  const remoteRequest = remoteRequests[0];
  const suggested = remoteRequest?.proposed_price ?? currentRide?.proposedPrice ?? 100;
  const earnings = history.filter((ride) => ride.status === "completed").reduce((sum, ride) => sum + ride.proposedPrice, 0);

  useEffect(() => { if (user?.role !== "driver") router.replace("/(tabs)" as never); }, [user?.role]);

  useEffect(() => {
    if (!driverOnline || backend.mode !== "ready") {
      return;
    }
    let active = true;
    let unsubscribe: () => void = () => undefined;
    const addRequest = (request: CloudRideRequest) => setRemoteRequests((items) => [request, ...items.filter((item) => item.id !== request.id)]);
    const refresh = async () => {
      const requests = await fetchOpenRideRequests(user?.name || "سائق مشوارك", driverVehicle);
      if (active) setRemoteRequests(requests);
    };
    void refresh().then(() => {
      if (active) unsubscribe = subscribeToOpenRideRequests(addRequest);
    });
    const timer = setInterval(() => { void refresh(); }, 15000);
    return () => { active = false; clearInterval(timer); unsubscribe(); };
  }, [backend.mode, driverOnline, driverVehicle, user?.name]);

  const counter = async (price: number) => {
    if (!Number.isFinite(price) || price < 10) {
      Alert.alert("السعر غير مناسب", "أدخل سعرًا لا يقل عن 10 جنيهات.");
      return;
    }
    if (remoteRequest) {
      const id = await submitDriverOffer({ requestId: remoteRequest.id, displayName: user?.name || "سائق مشوارك", vehicle: driverVehicle, price });
      if (!id) {
        Alert.alert("تعذّر إرسال العرض", "تحقق من إعداد Supabase ومن ملف SQL وتسجيل الدخول المجهول.");
        return;
      }
    } else {
      sendDriverCounterOffer(price);
    }
    setOfferSent(true);
  };
  const acceptRequest = async () => {
    if (!remoteRequest) {
      acceptDriverRequest(suggested);
      router.push("/ride" as never);
      return;
    }
    const accepted = await acceptCloudRideRequest({ request: remoteRequest, displayName: user?.name || "سائق مشوارك", vehicle: driverVehicle, price: suggested });
    if (!accepted) {
      Alert.alert("تعذّر قبول الطلب", "تحقق من إعداد Supabase وسياسات RLS وتسجيل الدخول المجهول.");
      return;
    }
    activateCloudRideAsDriver({ request: remoteRequest, rideId: accepted.rideId, driverName: user?.name || "أنت", vehicle: driverVehicle, price: suggested });
    setRemoteRequests((items) => items.filter((item) => item.id !== remoteRequest.id));
    router.push("/ride" as never);
  };
  return (
    <Page contentStyle={{ gap: 17, paddingBottom: 26 }}>
      <AppHeader title="وضع السائق" subtitle="طلبات قريبة وأرباحك" />
      {backend.mode === "demo" ? <DemoBanner message="طلبات وعروض تجريبية على هذا الجهاز؛ لن تصل لراكب حقيقي حتى إعداد Supabase." /> : null}
      <View style={[styles.card, { backgroundColor: driverOnline ? COLORS.soft : COLORS.white }]}>
        <View style={styles.rowBetween}>
          <View style={styles.row}><Switch value={driverOnline} onValueChange={setDriverOnline} trackColor={{ false: COLORS.line, true: COLORS.green }} thumbColor={driverOnline ? COLORS.greenDark : COLORS.white} /><Text style={{ color: driverOnline ? COLORS.greenDark : COLORS.muted, fontWeight: "800", fontSize: 13 }}>{driverOnline ? "متصل" : "غير متصل"}</Text></View>
          <View style={{ alignItems: "flex-end" }}><Text style={{ color: COLORS.ink, fontSize: 17, fontWeight: "800" }}>{driverOnline ? "أنت جاهز لاستقبال الطلبات" : "ابدأ الاتصال لاستقبال الطلبات"}</Text><Text style={styles.muted}>مرحبًا {user?.name || "يا سائق"}</Text></View>
        </View>
      </View>
      <SectionTitle title="مركبتك" />
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
        {VEHICLES.map((item) => <Chip key={item.id} title={item.title} selected={driverVehicle === item.id} icon={item.icon as never} onPress={() => setDriverVehicle(item.id)} />)}
      </View>
      <View style={styles.card}>
        <View style={styles.rowBetween}><View style={{ alignItems: "flex-end" }}><Text style={{ fontSize: 21, color: COLORS.ink, fontWeight: "900" }}>{earnings.toLocaleString("ar-EG")} ج.م</Text><Text style={styles.muted}>من الرحلات المكتملة على هذا الجهاز</Text></View><View style={{ width: 45, height: 45, borderRadius: 15, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" }}><Icon name="wallet-outline" color={COLORS.greenDark} /></View></View>
      </View>
      {driverOnline ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}><View style={styles.tag}><Text style={styles.tagText}>{remoteRequest ? "طلب مباشر • Supabase" : "طلب قريب • توضيحي"}</Text></View><Text style={{ fontSize: 16, color: COLORS.ink, fontWeight: "800" }}>مشوار جديد</Text></View>
          <View style={styles.row}><Icon name="radio-button-on" size={15} color={COLORS.greenDark} /><Text style={[styles.body, { flex: 1 }]}>{remoteRequest?.pickup_label ?? "ميدان التحرير، القاهرة"}</Text></View>
          <View style={styles.row}><Icon name="location" size={16} color={COLORS.ink} /><Text style={[styles.body, { flex: 1 }]}>{remoteRequest?.destination_label ?? "مدينة نصر، القاهرة"}</Text></View>
          {remoteRequest?.scheduled_at ? <Text style={[styles.muted, { color: COLORS.greenDark }]}>حجز مسبق • {new Date(remoteRequest.scheduled_at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</Text> : null}
          <View style={styles.rowBetween}><Text style={{ fontSize: 20, color: COLORS.greenDark, fontWeight: "900" }}>{suggested} ج.م</Text><Text style={styles.muted}>السعر المقترح من الراكب</Text></View>
          {offerSent ? <Text style={{ textAlign: "right", color: COLORS.greenDark, fontSize: 12, fontWeight: "800" }}>{remoteRequest ? "تم إرسال عرضك للراكب؛ ويمكنه قبول السعر أو التفاوض." : "تم تسجيل عرض تجريبي على هذا الجهاز."}</Text> : null}
          <PrimaryButton title="قبول السعر فورًا" icon="checkmark-circle-outline" onPress={() => { void acceptRequest(); }} />
          <View style={styles.row}>
            <SecondaryButton title={`+10 ج • ${suggested + 10}`} onPress={() => counter(suggested + 10)} style={{ flex: 1 }} />
            <SecondaryButton title={`+20 ج • ${suggested + 20}`} onPress={() => counter(suggested + 20)} style={{ flex: 1 }} />
          </View>
          <View style={styles.row}>
            <TextInput value={manualPrice} onChangeText={(value) => setManualPrice(value.replace(/[^0-9]/g, "").slice(0, 5))} keyboardType="number-pad" placeholder="سعر يدوي" placeholderTextColor={COLORS.muted} style={{ minHeight: 46, flex: 1, borderRadius: 13, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.bg, paddingHorizontal: 12, textAlign: "right", color: COLORS.ink }} />
            <SecondaryButton title="إرسال السعر" onPress={() => counter(Number(manualPrice))} icon="paper-plane-outline" />
          </View>
        </View>
      ) : (
        <View style={[styles.card, { alignItems: "center", paddingVertical: 28 }]}><Icon name="radio-outline" size={32} color={COLORS.muted} /><Text style={{ textAlign: "center", color: COLORS.ink, fontWeight: "800", fontSize: 15 }}>أنت غير متصل الآن</Text><Text style={[styles.muted, { textAlign: "center" }]}>غيّر المفتاح إلى «متصل» لتجربة استقبال طلب.</Text></View>
      )}
      <SecondaryButton title="سجل الرحلات والأرباح" icon="receipt-outline" onPress={() => router.push("/(tabs)/trips" as never)} />
    </Page>
  );
}
