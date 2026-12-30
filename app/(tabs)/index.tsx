import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { MapPanel } from "@/components/mashwarak/MapPanel";
import { SideMenu } from "@/components/mashwarak/SideMenu";
import { AppHeader, Chip, COLORS, DemoBanner, Icon, Page, PrimaryButton, SectionTitle, styles } from "@/components/mashwarak/ui";
import { SERVICES, VEHICLES, haversineKm, type ServiceType, type VehicleType } from "@/lib/mashwarak/domain";
import { useMashwarak } from "@/lib/mashwarak/store";

const DEFAULT_ORIGIN = { latitude: 30.0444, longitude: 31.2357 };
const DEFAULT_DESTINATION = { latitude: 30.0611, longitude: 31.3275 };

export default function HomeScreen() {
  const { user, backend, service, vehicle, setService, setVehicle, requestRide } = useMashwarak();
  const [menuVisible, setMenuVisible] = useState(false);
  const [origin, setOrigin] = useState("ميدان التحرير، القاهرة");
  const [destination, setDestination] = useState("مدينة نصر، القاهرة");
  const [price, setPrice] = useState("100");
  const [coordinate, setCoordinate] = useState(DEFAULT_ORIGIN);
  const distanceKm = useMemo(() => haversineKm(coordinate, DEFAULT_DESTINATION) * 1.25, [coordinate]);

  const locateMe = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("إذن الموقع", "يمكنك إدخال نقطة الانطلاق يدويًا، ولا يلزم الموقع لاستخدام التطبيق.");
        return;
      }
      const point = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoordinate({ latitude: point.coords.latitude, longitude: point.coords.longitude });
      setOrigin("موقعي الحالي");
    } catch {
      Alert.alert("تعذر تحديد الموقع", "أدخل نقطة الانطلاق يدويًا أو تحقق من إعدادات الموقع.");
    }
  };

  const submitRequest = () => {
    const fare = Number(price.replace(/[^0-9]/g, ""));
    if (!origin.trim() || !destination.trim()) {
      Alert.alert("أكمل تفاصيل المشوار", "أدخل نقطة الانطلاق والوجهة أولًا.");
      return;
    }
    if (!Number.isFinite(fare) || fare < 10) {
      Alert.alert("السعر غير مناسب", "اقترح أجرة تبدأ من 10 جنيهات.");
      return;
    }
    requestRide({ origin: origin.trim(), destination: destination.trim(), proposedPrice: fare, service, vehicle });
    router.push("/offers" as never);
  };

  return (
    <Page contentStyle={{ gap: 16, paddingBottom: 24 }}>
      <AppHeader title="مشوارك" subtitle={`${user?.name || "أهلًا بك"}، إلى أين نذهب؟`} onMenu={() => setMenuVisible(true)} />
      {backend.mode === "demo" || !backend.authReady ? <DemoBanner message={backend.message} /> : null}
      <View style={[styles.rowBetween, { marginTop: 1 }]}>
        <Text style={{ color: COLORS.muted, fontSize: 12 }}>المسافة {distanceKm.toFixed(1)} كم تقريبًا</Text>
        <Text style={{ color: COLORS.ink, fontSize: 16, fontWeight: "800" }}>اطلب مشوارًا</Text>
      </View>
      <MapPanel coordinate={coordinate} />
      <Pressable onPress={locateMe} style={{ alignSelf: "flex-end", marginTop: -8, flexDirection: "row", alignItems: "center", gap: 5 }}>
        <Text style={{ color: COLORS.greenDark, fontSize: 12, fontWeight: "700" }}>استخدم موقعي الحالي</Text><Icon name="locate" size={17} color={COLORS.greenDark} />
      </Pressable>

      <View style={[styles.card, { gap: 12 }]}>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 9 }}>
            <TextInput value={destination} onChangeText={setDestination} placeholder="إلى أين؟" placeholderTextColor="#98A093" style={{ minHeight: 44, textAlign: "right", fontSize: 14, color: COLORS.ink, borderBottomColor: COLORS.line, borderBottomWidth: 1 }} />
            <TextInput value={origin} onChangeText={setOrigin} placeholder="نقطة الانطلاق" placeholderTextColor="#98A093" style={{ minHeight: 44, textAlign: "right", fontSize: 14, color: COLORS.ink }} />
          </View>
          <View style={{ alignItems: "center", justifyContent: "center", gap: 8, width: 26 }}>
            <Icon name="radio-button-on" size={16} color={COLORS.greenDark} /><View style={{ height: 23, borderLeftWidth: 1, borderColor: "#B7C2B0" }} /><Icon name="location" size={18} color={COLORS.ink} />
          </View>
        </View>
        <Text style={[styles.muted, { marginTop: -2 }]}>المسافة تقريبية حسب موقع الخريطة، وقد تختلف عن الطريق الفعلي.</Text>
      </View>

      <SectionTitle title="اختر الخدمة" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 2 }}>
        {SERVICES.map((item) => {
          const selected = service === item.id;
          return (
            <Pressable key={item.id} onPress={() => setService(item.id as ServiceType)} style={{ width: 115, minHeight: 89, borderRadius: 17, padding: 12, borderWidth: 1, borderColor: selected ? COLORS.green : COLORS.line, backgroundColor: selected ? "#F0F8E2" : COLORS.white, alignItems: "flex-end", justifyContent: "space-between" }}>
              <Icon name={item.icon as never} size={21} color={selected ? COLORS.greenDark : COLORS.muted} />
              <View style={{ alignItems: "flex-end" }}><Text style={{ color: COLORS.ink, fontSize: 12, fontWeight: "800" }}>{item.title}</Text><Text style={{ color: COLORS.muted, fontSize: 9, marginTop: 3 }}>{item.subtitle}</Text></View>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionTitle title="نوع المركبة" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
        {VEHICLES.map((item) => <Chip key={item.id} title={item.title} selected={vehicle === item.id} icon={item.icon as never} onPress={() => setVehicle(item.id as VehicleType)} />)}
      </ScrollView>

      <View style={[styles.card, { padding: 14 }]}>
        <View style={styles.rowBetween}>
          <TextInput value={price} onChangeText={(value) => setPrice(value.replace(/[^0-9]/g, "").slice(0, 5))} keyboardType="number-pad" style={{ minWidth: 95, minHeight: 42, color: COLORS.ink, fontSize: 21, fontWeight: "900", textAlign: "right" }} />
          <View style={{ alignItems: "flex-end" }}><Text style={{ color: COLORS.ink, fontWeight: "800", fontSize: 15 }}>اقترح أجرتك</Text><Text style={styles.muted}>والسائق يقدر يوافق أو يفاوض</Text></View>
        </View>
        <View style={{ height: 1, backgroundColor: COLORS.line }} />
        <View style={styles.rowBetween}><Text style={{ color: COLORS.muted, fontSize: 12 }}>جنيه مصري</Text><Text style={{ color: COLORS.greenDark, fontSize: 12, fontWeight: "800" }}>EGP</Text></View>
      </View>
      <PrimaryButton title="اعرض طلبي على السائقين" icon="search" onPress={submitRequest} />
      <Text style={{ color: COLORS.muted, textAlign: "center", fontSize: 10, marginTop: -9 }}>تجربة توضيحية — لا يتم إرسال طلب حقيقي إلى سائق حتى إعداد Supabase.</Text>
      <SideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
    </Page>
  );
}
