import { useMemo, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";
import { RouteMap } from "@/components/route-map";
import { calculateDistanceKm, estimateFare, formatEgp, STATUS_STEPS, VEHICLES, type Vehicle } from "@/lib/ride-domain";
import { DEFAULT_DESTINATION, DEFAULT_PICKUP, useMashwarState, type DriverOffer, type MapPoint } from "@/hooks/use-mashwar-state";

const C = { forest: "#17664F", forestDark: "#124C3B", mint: "#DDF2E8", lime: "#D8ED73", ink: "#1C2B25", muted: "#718078", paper: "#F6F8F4", white: "#FFFFFF", line: "#E4EAE3", amber: "#F4BD59", red: "#B94A46" };
type Panel = "home" | "profile" | "history";
const vehicles: Vehicle[] = ["car", "tuktuk", "microbus", "motorcycle"];

export default function HomeScreen() {
  const app = useMashwarState();
  const { state } = app;
  const [panel, setPanel] = useState<Panel>("home");
  const [pickup, setPickup] = useState<MapPoint>(DEFAULT_PICKUP);
  const [destination, setDestination] = useState<MapPoint>(DEFAULT_DESTINATION);
  const [mapTarget, setMapTarget] = useState<"pickup" | "destination">("pickup");
  const [vehicle, setVehicle] = useState<Vehicle>("car");
  const [fareInput, setFareInput] = useState("30");
  const [counterInput, setCounterInput] = useState("");
  const [notice, setNotice] = useState("");
  const distanceKm = useMemo(() => Math.max(0.8, calculateDistanceKm(pickup, destination)), [pickup, destination]);
  const suggestedFare = estimateFare(distanceKm, vehicle);
  const activeRide = state.ride && state.ride.status !== "cancelled" ? state.ride : undefined;
  const earnings = state.history.reduce((sum, trip) => sum + trip.amount, 0);
  const stageIndex = activeRide ? STATUS_STEPS.findIndex((item) => item.status === activeRide.status) : -1;

  const createRide = () => {
    const amount = Number(fareInput.trim().replace(",", "."));
    if (!Number.isFinite(amount) || amount < 10 || amount > 5000) { setNotice("اكتب سعرًا بين ١٠ و٥٠٠٠ جنيه."); return; }
    setNotice("");
    app.requestRide({ pickup, destination, distanceKm, vehicle, passengerFare: Math.round(amount) });
  };
  const pickPoint = (point: MapPoint) => {
    if (mapTarget === "pickup") setPickup(point); else setDestination(point);
    setNotice(`تم تحديد ${mapTarget === "pickup" ? "نقطة الانطلاق" : "الوجهة"}: ${point.name}`);
  };
  const sendCounter = (value: number) => {
    if (!Number.isFinite(value) || value < 10) { setNotice("أدخل سعرًا صحيحًا لا يقل عن ١٠ جنيهات."); return; }
    app.sendCounterOffer(value);
    setNotice(`تم إرسال عرض ${formatEgp(value)} للراكب.`);
  };
  const statusLabel = activeRide ? STATUS_STEPS.find((step) => step.status === activeRide.status)?.label : "";

  if (!app.loaded) return <View style={styles.loading}><ActivityIndicator size="large" color={C.forest} /><Text style={styles.muted}>جارٍ تجهيز مشوارك…</Text></View>;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandGlyph}>م</Text></View>
            <View><Text style={styles.brandName}>مشوارك</Text><Text style={styles.brandCaption}>اتفقوا على أجرة تناسبكم</Text></View>
          </View>
          <Pressable style={styles.profileIcon} onPress={() => setPanel("profile")}><Text style={styles.profileIconText}>{state.mode === "driver" ? "س" : "ر"}</Text></Pressable>
        </View>

        <View style={styles.modeSwitch}>
          <Pressable onPress={() => { app.setMode("passenger"); setPanel("home"); setNotice(""); }} style={[styles.modeButton, state.mode === "passenger" && styles.modeActive]}><Text style={[styles.modeText, state.mode === "passenger" && styles.modeTextActive]}>راكب</Text></Pressable>
          <Pressable onPress={() => { app.setMode("driver"); setPanel("home"); setNotice(""); }} style={[styles.modeButton, state.mode === "driver" && styles.modeActive]}><Text style={[styles.modeText, state.mode === "driver" && styles.modeTextActive]}>سائق</Text></Pressable>
        </View>

        {!app.backendReady && <View style={styles.warning}><Text style={styles.warningText}>{app.storageWarning ? "تعذر الاتصال بـ Supabase أو لم تُضبط إعداداته. أضف رابط المشروع ومفتاحه العام ثم أعد المحاولة." : "جارٍ الاتصال بالخدمة…"}</Text></View>}
        {notice ? <Pressable onPress={() => setNotice("")} style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></Pressable> : null}

        {panel === "profile" ? (
          <View style={styles.panelContent}>
            <SectionHeading eyebrow="حسابك على هذا الجهاز" title="ملف السائق" detail="ملفك محفوظ في قاعدة البيانات المرتبطة بالتطبيق." />
            <View style={styles.card}>
              <Field label="الاسم" value={state.driver.name} placeholder="اسم السائق" onChangeText={(name) => app.setDriver({ ...state.driver, name })} />
              <Field label="رقم الهاتف" value={state.driver.phone} placeholder="01xxxxxxxxx" keyboardType="phone-pad" onChangeText={(phone) => app.setDriver({ ...state.driver, phone })} />
              <Text style={styles.fieldLabel}>المركبة الأساسية</Text>
              <View style={styles.vehicleGrid}>{vehicles.map((item) => <VehiclePill key={item} id={item} active={state.driver.vehicle === item} onPress={() => app.setDriver({ ...state.driver, vehicle: item })} />)}</View>
              <PrimaryButton label="حفظ والعودة" onPress={() => { setPanel("home"); setNotice("تم حفظ الملف على هذا الجهاز."); }} />
            </View>
          </View>
        ) : panel === "history" ? (
          <View style={styles.panelContent}>
            <SectionHeading eyebrow="ملخص السائق" title="الرحلات والأرباح" detail="الرحلات المكتملة المسجلة في حسابك." />
            <View style={styles.statsRow}>
              <StatCard label="رحلات مكتملة" value={String(state.history.length)} icon="✓" />
              <StatCard label="إجمالي الدخل" value={formatEgp(earnings)} icon="ج" />
            </View>
            {state.history.length === 0 ? <EmptyState title="لسه مفيش رحلات مكتملة" detail="لما تنهي أول رحلة، هتلاقي ملخصها هنا." /> : state.history.map((trip) => <View style={styles.historyCard} key={trip.id}><View style={styles.historyTop}><Text style={styles.historyAmount}>{formatEgp(trip.amount)}</Text><Text style={styles.historyDate}>مكتملة</Text></View><Text style={styles.routeText}>{trip.pickup} ← {trip.destination}</Text></View>)}
          </View>
        ) : state.mode === "passenger" ? (
          <View style={styles.panelContent}>
            {!activeRide ? <>
              <SectionHeading eyebrow="اطلب مشوارك" title="إنت رايح فين؟" detail="اقترح السعر، واختار العرض اللي يناسبك." />
              <View style={styles.mapTabs}>
                <Pressable onPress={() => setMapTarget("pickup")} style={[styles.mapTab, mapTarget === "pickup" && styles.mapTabActive]}><Text style={styles.mapTabIcon}>●</Text><Text style={[styles.mapTabText, mapTarget === "pickup" && styles.mapTabTextActive]}>تحديد الانطلاق</Text></Pressable>
                <Pressable onPress={() => setMapTarget("destination")} style={[styles.mapTab, mapTarget === "destination" && styles.mapTabActive]}><Text style={styles.mapTabIcon}>◆</Text><Text style={[styles.mapTabText, mapTarget === "destination" && styles.mapTabTextActive]}>تحديد الوصول</Text></Pressable>
              </View>
              <RouteMap pickup={pickup} destination={destination} pointToSelect={mapTarget} onSelect={pickPoint} />
              <View style={styles.routeFields}>
                <Field label="من" value={pickup.name} placeholder="ابحث عن نقطة الانطلاق" onChangeText={(name) => setPickup({ ...pickup, name })} />
                <View style={styles.routeDivider} />
                <Field label="إلى" value={destination.name} placeholder="ابحث عن الوجهة" onChangeText={(name) => setDestination({ ...destination, name })} />
              </View>
              <View style={styles.distanceHint}><Text style={styles.distanceDot}>●</Text><Text style={styles.distanceText}>المسافة التقريبية {distanceKm.toFixed(1)} كم</Text><Text style={styles.mapSource}>OpenStreetMap</Text></View>
              <Text style={styles.fieldLabel}>اختار المركبة</Text>
              <View style={styles.vehicleGrid}>{vehicles.map((item) => <VehiclePill key={item} id={item} active={vehicle === item} onPress={() => { setVehicle(item); setFareInput(String(estimateFare(distanceKm, item))); }} />)}</View>
              <View style={styles.priceCard}>
                <View style={styles.priceTop}><View><Text style={styles.priceLabel}>السعر المقترح</Text><Text style={styles.priceHint}>عدّله براحتك، والدفع كاش</Text></View><View style={styles.cashPill}><Text style={styles.cashPillText}>نقدي</Text></View></View>
                <View style={styles.priceInputRow}><Text style={styles.currency}>ج.م</Text><TextInput value={fareInput} onChangeText={setFareInput} keyboardType="numeric" style={styles.priceInput} textAlign="left" accessibilityLabel="السعر المقترح بالجنيه المصري" /><Text style={styles.currency}>جنيه</Text></View>
                <Pressable onPress={() => setFareInput(String(suggestedFare))} style={styles.suggestion}><Text style={styles.suggestionText}>اقتراح تقريبي: {formatEgp(suggestedFare)} · اضغط للتطبيق</Text></Pressable>
              </View>
              <PrimaryButton label="اطلب المشوار" sublabel="هنوصّل طلبك للسائقين" onPress={createRide} />
              <Text style={styles.demoNote}></Text>
            </> : <>
              <SectionHeading eyebrow={activeRide.status === "searching" ? "طلبك وصل للسائقين" : "رحلتك ماشية"} title={activeRide.status === "searching" ? "اختار العرض المناسب" : statusLabel || "تفاصيل الرحلة"} detail={`${activeRide.pickup.name} ← ${activeRide.destination.name}`} />
              <View style={styles.liveMap}><RouteMap pickup={activeRide.pickup} destination={activeRide.destination} pointToSelect={"pickup"} onSelect={() => undefined} /></View>
              <View style={styles.tripSummary}><View><Text style={styles.summaryCaption}>سعرك المقترح</Text><Text style={styles.summaryPrice}>{formatEgp(activeRide.passengerFare)}</Text></View><View style={styles.summaryDivider} /><View><Text style={styles.summaryCaption}>المسافة</Text><Text style={styles.summaryValue}>{activeRide.distanceKm.toFixed(1)} كم</Text></View><View style={styles.summaryCash}><Text style={styles.cashPillText}>كاش</Text></View></View>
              {activeRide.status === "searching" ? <>
                <Text style={styles.offersTitle}>عروض السائقين <Text style={styles.offersCount}>{activeRide.offers.length}/٣</Text></Text>
                {activeRide.offers.length === 0 ? <View style={styles.waitCard}><ActivityIndicator color={C.forest} /><Text style={styles.waitText}>بندور على سائقين قريبين…</Text><Text style={styles.waitSubtext}>ستظهر العروض الحقيقية عند إرسالها من السائقين.</Text></View> : activeRide.offers.map((offer) => <OfferCard key={offer.id} offer={offer} selected={false} onAccept={() => { app.acceptOffer(offer); setNotice(`قبلت عرض ${offer.driverName}.`); }} />)}
                <SecondaryButton label="إلغاء الطلب" onPress={() => { app.cancelRide(); setNotice("تم إلغاء الطلب."); }} destructive />
              </> : <>
                <TrackingSteps activeIndex={stageIndex} />
                <View style={styles.driverMiniCard}><View style={styles.driverAvatar}><Text style={styles.driverAvatarText}>{activeRide.acceptedOffer?.driverName.slice(0, 1) || "س"}</Text></View><View style={styles.driverDetails}><Text style={styles.driverName}>{activeRide.acceptedOffer?.driverName || "سائق مشوار"}</Text><Text style={styles.driverMeta}>★ {activeRide.acceptedOffer?.rating.toFixed(1) || "5.0"} · {VEHICLES[activeRide.acceptedOffer?.vehicle || activeRide.vehicle].label} · يصل خلال {activeRide.acceptedOffer?.eta || 5} دقائق</Text></View><Text style={styles.acceptedPrice}>{formatEgp(activeRide.acceptedOffer?.amount || activeRide.passengerFare)}</Text></View>
                {activeRide.status === "completed" ? <><RatingCard rating={activeRide.rating} onRate={app.setRating} /><PrimaryButton label="اطلب مشوارًا جديدًا" onPress={() => { app.cancelRide(); setNotice("جاهز لطلب مشوار جديد."); }} /></> : <><PrimaryButton label={activeRide.status === "in_progress" ? "إنهاء الرحلة" : activeRide.status === "arrived" ? "بدء الرحلة" : "تأكيد وصول السائق"} onPress={app.advanceRide} /><SecondaryButton label="إلغاء الرحلة" onPress={() => { app.cancelRide(); setNotice("تم إلغاء الرحلة."); }} destructive /></>}
              </>}
            </>}
          </View>
        ) : (
          <View style={styles.panelContent}>
            <View style={styles.driverWelcome}><Text style={styles.driverWelcomeEyebrow}>مساحة السائق</Text><Text style={styles.driverWelcomeTitle}>أهلاً {state.driver.name.split(" ")[0] || "يا سائق"}</Text><Text style={styles.driverWelcomeCopy}>اختار طلبًا، واتفقوا على الأجرة مباشرة.</Text></View>
            <Pressable onPress={() => app.setOnline(!state.online)} style={[styles.onlineCard, state.online && styles.onlineCardOn]}><View style={[styles.onlineDot, state.online && styles.onlineDotOn]} /><View style={{ flex: 1 }}><Text style={styles.onlineTitle}>{state.online ? "أنت متصل" : "أنت غير متصل"}</Text><Text style={styles.onlineSub}>{state.online ? "جاهز لاستقبال طلبات الركاب" : "اتصل عشان تظهر لك الطلبات"}</Text></View><Text style={[styles.onlineAction, state.online && styles.onlineActionOn]}>{state.online ? "إيقاف" : "اتصال"}</Text></Pressable>
            <View style={styles.statsRow}><StatCard label="رحلات مكتملة" value={String(state.history.length)} icon="✓" /><StatCard label="إجمالي الدخل" value={formatEgp(earnings)} icon="ج" /></View>
            {activeRide?.status === "searching" && state.online ? <>
              <Text style={styles.sectionTitle}>طلب متاح بالقرب منك</Text>
              <View style={styles.requestCard}><View style={styles.requestBadge}><Text style={styles.requestBadgeText}>طلب راكب</Text></View><Text style={styles.requestRoute}>{activeRide.pickup.name} ← {activeRide.destination.name}</Text><Text style={styles.requestMeta}>المسافة {activeRide.distanceKm.toFixed(1)} كم · {VEHICLES[activeRide.vehicle].label}</Text><View style={styles.requestFareRow}><Text style={styles.requestFareLabel}>السعر المقترح</Text><Text style={styles.requestFare}>{formatEgp(activeRide.passengerFare)}</Text></View><Text style={styles.fieldLabel}>قدّم سعرك</Text><View style={styles.counterRow}><Pressable style={styles.quickOffer} onPress={() => { setCounterInput(String(activeRide.passengerFare + 10)); sendCounter(activeRide.passengerFare + 10); }}><Text style={styles.quickOfferText}>+١٠ ج</Text></Pressable><Pressable style={styles.quickOffer} onPress={() => { setCounterInput(String(activeRide.passengerFare + 20)); sendCounter(activeRide.passengerFare + 20); }}><Text style={styles.quickOfferText}>+٢٠ ج</Text></Pressable><TextInput style={styles.counterInput} value={counterInput} onChangeText={setCounterInput} keyboardType="numeric" placeholder="سعرك" textAlign="center" /></View><View style={styles.requestButtons}><Pressable style={styles.acceptFare} onPress={app.acceptPassengerFare}><Text style={styles.acceptFareText}>اقبل سعر الراكب</Text></Pressable><Pressable style={styles.counterButton} onPress={() => sendCounter(Number(counterInput))}><Text style={styles.counterButtonText}>إرسال عرضك</Text></Pressable></View></View>
              {activeRide.offers.filter((offer) => !offer.isBot).length > 0 && <View style={styles.notice}><Text style={styles.noticeText}>تم إرسال {activeRide.offers.filter((offer) => !offer.isBot).length} عرض للراكب. يمكنك قبول طلبه إذا فضّلت ذلك.</Text></View>}
            </> : activeRide && activeRide.status !== "searching" ? <>
              <Text style={styles.sectionTitle}>الرحلة النشطة</Text><View style={styles.requestCard}><Text style={styles.requestRoute}>{activeRide.pickup.name} ← {activeRide.destination.name}</Text><Text style={styles.requestMeta}>{statusLabel}</Text><Text style={styles.requestFare}>{formatEgp(activeRide.acceptedOffer?.amount || activeRide.passengerFare)}</Text>{activeRide.status !== "completed" && <PrimaryButton label={activeRide.status === "in_progress" ? "إنهاء الرحلة" : activeRide.status === "arrived" ? "بدء الرحلة" : "تأكيد الوصول"} onPress={app.advanceRide} />}{activeRide.status === "completed" && <Text style={styles.demoNote}>اكتملت الرحلة وأضيفت إلى سجل الأرباح.</Text>}</View>
            </> : <EmptyState title={state.online ? "مفيش طلبات قريبة دلوقتي" : "اتصل لعرض الطلبات"} detail="عند توفر طلبات فعلية ستظهر هنا تلقائيًا." />}
            <Pressable onPress={() => setPanel("profile")} style={styles.profileLink}><Text style={styles.profileLinkIcon}>◉</Text><View style={{ flex: 1 }}><Text style={styles.profileLinkTitle}>ملف السائق</Text><Text style={styles.profileLinkSub}>{state.driver.name} · {VEHICLES[state.driver.vehicle].label}</Text></View><Text style={styles.chevron}>‹</Text></Pressable>
          </View>
        )}

        <View style={styles.bottomNav}>
          <NavItem icon="⌂" label="الرئيسية" active={panel === "home"} onPress={() => setPanel("home")} />
          <NavItem icon="▤" label="الرحلات" active={panel === "history"} onPress={() => setPanel("history")} />
          <NavItem icon="◉" label="ملفي" active={panel === "profile"} onPress={() => setPanel("profile")} />
        </View>
        <Text style={styles.footer}>مشوارك · الأسعار بالجنيه المصري · الدفع نقدًا</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SectionHeading({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return <View style={styles.sectionHeading}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.pageTitle}>{title}</Text><Text style={styles.pageDetail}>{detail}</Text></View>;
}
function Field({ label, value, placeholder, onChangeText, keyboardType }: { label: string; value: string; placeholder: string; onChangeText: (value: string) => void; keyboardType?: "default" | "phone-pad" | "numeric" }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9BA79F" keyboardType={keyboardType || "default"} style={styles.fieldInput} textAlign="right" accessibilityLabel={label} /></View>;
}
function PrimaryButton({ label, sublabel, onPress }: { label: string; sublabel?: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Text style={styles.primaryButtonText}>{label}</Text>{sublabel ? <Text style={styles.primaryButtonSub}>{sublabel}</Text> : null}<Text style={styles.primaryArrow}>←</Text></Pressable>;
}
function SecondaryButton({ label, onPress, destructive }: { label: string; onPress: () => void; destructive?: boolean }) {
  return <Pressable onPress={onPress} style={[styles.secondaryButton, destructive && styles.destructiveButton]}><Text style={[styles.secondaryButtonText, destructive && styles.destructiveText]}>{label}</Text></Pressable>;
}
function VehiclePill({ id, active, onPress }: { id: Vehicle; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.vehiclePill, active && styles.vehiclePillActive]}><Text style={styles.vehicleIcon}>{VEHICLES[id].icon}</Text><Text style={[styles.vehicleLabel, active && styles.vehicleLabelActive]}>{VEHICLES[id].label}</Text></Pressable>;
}
function OfferCard({ offer, selected, onAccept }: { offer: DriverOffer; selected: boolean; onAccept: () => void }) {
  return <View style={[styles.offerCard, selected && styles.offerSelected]}><View style={styles.offerTop}><View style={styles.driverAvatar}><Text style={styles.driverAvatarText}>{offer.driverName.slice(0, 1)}</Text></View><View style={styles.offerPerson}><Text style={styles.driverName}>{offer.driverName}</Text><Text style={styles.driverMeta}>★ {offer.rating.toFixed(1)} · {VEHICLES[offer.vehicle].label}{offer.isBot ? " · سائق تجريبي" : ""}</Text></View><View style={styles.offerPriceWrap}><Text style={styles.offerPrice}>{formatEgp(offer.amount)}</Text><Text style={styles.offerEta}>يصل خلال {offer.eta} د</Text></View></View><Pressable onPress={onAccept} style={styles.acceptOffer}><Text style={styles.acceptOfferText}>اقبل العرض</Text></Pressable></View>;
}
function TrackingSteps({ activeIndex }: { activeIndex: number }) {
  return <View style={styles.trackingCard}>{STATUS_STEPS.map((step, index) => <View key={step.status} style={styles.trackStep}><View style={[styles.trackDot, index <= activeIndex && styles.trackDotActive]}><Text style={styles.trackCheck}>{index < activeIndex ? "✓" : index + 1}</Text></View><Text style={[styles.trackLabel, index === activeIndex && styles.trackLabelActive]}>{step.label}</Text>{index < STATUS_STEPS.length - 1 && <View style={[styles.trackLine, index < activeIndex && styles.trackLineActive]} />}</View>)}</View>;
}
function RatingCard({ rating, onRate }: { rating?: number; onRate: (rating: number) => void }) {
  return <View style={styles.ratingCard}><Text style={styles.ratingTitle}>{rating ? "شكرًا على تقييمك" : "قيّم رحلتك"}</Text><View style={styles.stars}>{[1, 2, 3, 4, 5].map((star) => <Pressable key={star} onPress={() => onRate(star)}><Text style={[styles.star, (rating || 0) >= star && styles.starOn]}>★</Text></Pressable>)}</View></View>;
}
function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return <View style={styles.statCard}><View style={styles.statIcon}><Text style={styles.statIconText}>{icon}</Text></View><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
}
function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <View style={styles.emptyState}><View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>↗</Text></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyDetail}>{detail}</Text></View>;
}
function NavItem({ icon, label, active, onPress }: { icon: string; label: string; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.navItem}><Text style={[styles.navIcon, active && styles.navActive]}>{icon}</Text><Text style={[styles.navLabel, active && styles.navActive]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.paper }, scroll: { paddingHorizontal: 20, paddingTop: Platform.OS === "web" ? 18 : 12, paddingBottom: 26, maxWidth: 620, width: "100%", alignSelf: "center" }, loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: C.paper }, muted: { color: C.muted, writingDirection: "rtl" },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 19 }, brandRow: { flexDirection: "row-reverse", alignItems: "center", gap: 11 }, brandMark: { width: 46, height: 46, borderRadius: 16, backgroundColor: C.forest, alignItems: "center", justifyContent: "center" }, brandGlyph: { color: C.lime, fontSize: 25, fontWeight: "900" }, brandName: { color: C.ink, fontSize: 21, fontWeight: "900", textAlign: "right", writingDirection: "rtl" }, brandCaption: { color: C.muted, fontSize: 11, marginTop: 2, textAlign: "right", writingDirection: "rtl" }, profileIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }, profileIconText: { color: C.forest, fontSize: 18, fontWeight: "800" },
  modeSwitch: { flexDirection: "row-reverse", backgroundColor: "#E9EEE8", borderRadius: 16, padding: 4, marginBottom: 24 }, modeButton: { flex: 1, borderRadius: 12, alignItems: "center", paddingVertical: 10 }, modeActive: { backgroundColor: C.white, shadowColor: "#123", shadowOpacity: 0.08, shadowRadius: 5, elevation: 2 }, modeText: { color: C.muted, fontSize: 14, fontWeight: "700" }, modeTextActive: { color: C.forestDark },
  panelContent: { gap: 15 }, sectionHeading: { marginBottom: 2 }, eyebrow: { color: C.forest, fontSize: 11, fontWeight: "800", textAlign: "right", letterSpacing: 0.4 }, pageTitle: { color: C.ink, fontSize: 27, lineHeight: 34, fontWeight: "900", textAlign: "right", writingDirection: "rtl", marginTop: 3 }, pageDetail: { color: C.muted, fontSize: 13, lineHeight: 20, textAlign: "right", writingDirection: "rtl", marginTop: 3 },
  mapTabs: { flexDirection: "row-reverse", gap: 8 }, mapTab: { flex: 1, minHeight: 42, borderRadius: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 7 }, mapTabActive: { borderColor: C.forest, backgroundColor: C.mint }, mapTabIcon: { color: C.forest, fontSize: 11 }, mapTabText: { color: C.muted, fontSize: 12, fontWeight: "700" }, mapTabTextActive: { color: C.forestDark }, routeFields: { backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 15, borderWidth: 1, borderColor: C.line }, field: { paddingVertical: 7 }, fieldLabel: { color: C.muted, fontSize: 11, fontWeight: "700", textAlign: "right", writingDirection: "rtl", marginBottom: 6 }, fieldInput: { color: C.ink, fontSize: 14, fontWeight: "600", padding: 0, minHeight: 24, writingDirection: "rtl" }, routeDivider: { height: 1, backgroundColor: C.line, marginRight: 30 }, distanceHint: { flexDirection: "row-reverse", alignItems: "center", gap: 7, marginTop: -5 }, distanceDot: { color: C.forest, fontSize: 10 }, distanceText: { color: C.muted, fontSize: 11, writingDirection: "rtl" }, mapSource: { color: "#99A59D", fontSize: 9, marginRight: "auto" },
  vehicleGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }, vehiclePill: { flexGrow: 1, flexBasis: "22%", minWidth: 68, alignItems: "center", gap: 4, paddingVertical: 11, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.white }, vehiclePillActive: { backgroundColor: C.mint, borderColor: C.forest }, vehicleIcon: { fontSize: 21 }, vehicleLabel: { color: C.muted, fontSize: 11, fontWeight: "700" }, vehicleLabelActive: { color: C.forestDark },
  priceCard: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 }, priceTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }, priceLabel: { color: C.ink, fontSize: 14, fontWeight: "800", textAlign: "right" }, priceHint: { color: C.muted, fontSize: 11, marginTop: 4, textAlign: "right" }, cashPill: { backgroundColor: C.mint, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20 }, cashPillText: { color: C.forestDark, fontSize: 11, fontWeight: "800" }, priceInputRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 11 }, currency: { color: C.muted, fontSize: 12, fontWeight: "700" }, priceInput: { minWidth: 112, color: C.forestDark, fontSize: 34, fontWeight: "900", padding: 0 }, suggestion: { backgroundColor: "#F3F7EF", borderRadius: 10, alignItems: "center", paddingVertical: 9 }, suggestionText: { color: C.forest, fontSize: 11, fontWeight: "700" }, primaryButton: { backgroundColor: C.forest, minHeight: 54, borderRadius: 17, alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 50, position: "relative", marginTop: 1 }, pressed: { opacity: 0.84 }, primaryButtonText: { color: C.white, fontSize: 15, fontWeight: "900" }, primaryButtonSub: { color: "#D3E8DD", fontSize: 10, marginTop: 3 }, primaryArrow: { position: "absolute", left: 19, color: C.lime, fontSize: 20, top: 14 }, demoNote: { color: C.muted, fontSize: 10, lineHeight: 16, textAlign: "center", writingDirection: "rtl", marginTop: -7 },
  tripSummary: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: C.white, borderRadius: 17, padding: 14, borderWidth: 1, borderColor: C.line }, summaryCaption: { color: C.muted, fontSize: 10, textAlign: "right" }, summaryPrice: { color: C.forest, fontSize: 17, fontWeight: "900", marginTop: 4 }, summaryValue: { color: C.ink, fontSize: 15, fontWeight: "800", marginTop: 4 }, summaryDivider: { width: 1, height: 34, backgroundColor: C.line }, summaryCash: { backgroundColor: C.mint, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 16 }, offersTitle: { color: C.ink, textAlign: "right", fontWeight: "900", fontSize: 16, marginTop: 3 }, offersCount: { color: C.muted, fontSize: 12, fontWeight: "600" }, waitCard: { backgroundColor: C.white, borderRadius: 18, alignItems: "center", padding: 23, gap: 9, borderWidth: 1, borderColor: C.line }, waitText: { color: C.ink, fontWeight: "800", fontSize: 14 }, waitSubtext: { color: C.muted, fontSize: 11, textAlign: "center", writingDirection: "rtl" },
  offerCard: { backgroundColor: C.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line }, offerSelected: { borderColor: C.forest }, offerTop: { flexDirection: "row-reverse", alignItems: "center", gap: 10 }, driverAvatar: { width: 42, height: 42, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: C.mint }, driverAvatarText: { color: C.forest, fontSize: 18, fontWeight: "900" }, offerPerson: { flex: 1 }, driverName: { color: C.ink, textAlign: "right", fontSize: 13, fontWeight: "800" }, driverMeta: { color: C.muted, textAlign: "right", fontSize: 10, marginTop: 4, writingDirection: "rtl" }, offerPriceWrap: { alignItems: "flex-end" }, offerPrice: { color: C.forest, fontSize: 16, fontWeight: "900" }, offerEta: { color: C.muted, fontSize: 9, marginTop: 3 }, acceptOffer: { borderRadius: 11, borderWidth: 1, borderColor: C.forest, alignItems: "center", paddingVertical: 9, marginTop: 12 }, acceptOfferText: { color: C.forest, fontSize: 12, fontWeight: "800" },
  trackingCard: { backgroundColor: C.white, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.line }, trackStep: { minHeight: 39, flexDirection: "row-reverse", alignItems: "center", gap: 11 }, trackDot: { width: 23, height: 23, borderRadius: 12, borderWidth: 1, borderColor: "#CCD7CE", backgroundColor: "#F6F8F4", alignItems: "center", justifyContent: "center" }, trackDotActive: { backgroundColor: C.forest, borderColor: C.forest }, trackCheck: { color: C.white, fontSize: 10, fontWeight: "800" }, trackLabel: { color: C.muted, fontSize: 12, writingDirection: "rtl" }, trackLabelActive: { color: C.forestDark, fontWeight: "800" }, trackLine: { position: "absolute", right: 10, top: 30, width: 2, height: 16, backgroundColor: C.line }, trackLineActive: { backgroundColor: C.forest }, driverMiniCard: { flexDirection: "row-reverse", alignItems: "center", gap: 10, backgroundColor: C.white, borderRadius: 16, padding: 13, borderWidth: 1, borderColor: C.line }, driverDetails: { flex: 1 }, acceptedPrice: { color: C.forest, fontWeight: "900", fontSize: 13 }, ratingCard: { alignItems: "center", padding: 15, backgroundColor: C.white, borderRadius: 17, borderColor: C.line, borderWidth: 1 }, ratingTitle: { color: C.ink, fontWeight: "800" }, stars: { flexDirection: "row", gap: 9, marginTop: 6 }, star: { color: "#D5DDD6", fontSize: 27 }, starOn: { color: C.amber },
  secondaryButton: { minHeight: 45, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.white }, secondaryButtonText: { color: C.ink, fontWeight: "700", fontSize: 13 }, destructiveButton: { borderColor: "#F1D4D1", backgroundColor: "#FFF8F7" }, destructiveText: { color: C.red }, warning: { padding: 11, borderRadius: 12, backgroundColor: "#FFF2D8", marginBottom: 12 }, warningText: { color: "#78591F", fontSize: 11, textAlign: "right", writingDirection: "rtl" }, notice: { backgroundColor: C.mint, borderRadius: 12, padding: 11 }, noticeText: { color: C.forestDark, fontSize: 11, textAlign: "right", writingDirection: "rtl", lineHeight: 17 },
  driverWelcome: { backgroundColor: C.forest, borderRadius: 22, padding: 20, overflow: "hidden" }, driverWelcomeEyebrow: { color: C.lime, fontSize: 11, fontWeight: "800", textAlign: "right" }, driverWelcomeTitle: { color: C.white, fontSize: 25, fontWeight: "900", textAlign: "right", marginTop: 6 }, driverWelcomeCopy: { color: "#D8E8E0", textAlign: "right", fontSize: 12, marginTop: 4, writingDirection: "rtl" }, onlineCard: { flexDirection: "row-reverse", alignItems: "center", gap: 10, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 17, padding: 14 }, onlineCardOn: { borderColor: "#A7D1B9", backgroundColor: "#F2F8F2" }, onlineDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: "#A6B0A9" }, onlineDotOn: { backgroundColor: "#30A16F" }, onlineTitle: { color: C.ink, textAlign: "right", fontWeight: "800", fontSize: 13 }, onlineSub: { color: C.muted, textAlign: "right", fontSize: 10, marginTop: 3, writingDirection: "rtl" }, onlineAction: { color: C.forest, fontSize: 12, fontWeight: "800", paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, backgroundColor: C.mint }, onlineActionOn: { color: C.red, backgroundColor: "#FFF1EF" }, statsRow: { flexDirection: "row-reverse", gap: 9 }, statCard: { flex: 1, backgroundColor: C.white, padding: 14, borderRadius: 17, borderWidth: 1, borderColor: C.line, alignItems: "flex-end" }, statIcon: { width: 26, height: 26, borderRadius: 9, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }, statIconText: { color: C.forest, fontSize: 13, fontWeight: "900" }, statValue: { color: C.ink, fontSize: 18, fontWeight: "900", marginTop: 9, textAlign: "right" }, statLabel: { color: C.muted, fontSize: 10, marginTop: 3, textAlign: "right", writingDirection: "rtl" }, sectionTitle: { color: C.ink, fontSize: 16, fontWeight: "900", textAlign: "right" }, requestCard: { backgroundColor: C.white, borderRadius: 19, borderWidth: 1, borderColor: C.line, padding: 15, gap: 10 }, requestBadge: { alignSelf: "flex-end", backgroundColor: C.mint, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 }, requestBadgeText: { color: C.forest, fontSize: 10, fontWeight: "800" }, requestRoute: { color: C.ink, fontSize: 16, fontWeight: "900", textAlign: "right", writingDirection: "rtl" }, requestMeta: { color: C.muted, textAlign: "right", fontSize: 11, writingDirection: "rtl" }, requestFareRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", paddingVertical: 7, borderTopWidth: 1, borderTopColor: C.line }, requestFareLabel: { color: C.muted, fontSize: 11 }, requestFare: { color: C.forest, fontWeight: "900", fontSize: 18, textAlign: "right" }, counterRow: { flexDirection: "row-reverse", gap: 7 }, quickOffer: { borderRadius: 10, paddingHorizontal: 11, justifyContent: "center", backgroundColor: C.mint }, quickOfferText: { color: C.forest, fontSize: 11, fontWeight: "800" }, counterInput: { flex: 1, minHeight: 40, borderWidth: 1, borderColor: C.line, borderRadius: 10, color: C.ink, fontWeight: "700" }, requestButtons: { flexDirection: "row-reverse", gap: 8 }, acceptFare: { flex: 1, minHeight: 43, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: C.forest }, acceptFareText: { color: C.white, fontWeight: "800", fontSize: 11 }, counterButton: { flex: 1, minHeight: 43, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: C.mint }, counterButtonText: { color: C.forest, fontWeight: "800", fontSize: 11 },
  profileLink: { flexDirection: "row-reverse", alignItems: "center", gap: 11, borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 14, marginTop: 3 }, profileLinkIcon: { color: C.forest, fontSize: 19 }, profileLinkTitle: { color: C.ink, fontWeight: "800", textAlign: "right", fontSize: 12 }, profileLinkSub: { color: C.muted, textAlign: "right", fontSize: 10, marginTop: 3 }, chevron: { color: C.muted, fontSize: 22 }, historyCard: { backgroundColor: C.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line }, historyTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }, historyAmount: { color: C.forest, fontSize: 16, fontWeight: "900" }, historyDate: { color: C.muted, fontSize: 10 }, routeText: { color: C.ink, textAlign: "right", writingDirection: "rtl", fontSize: 12, marginTop: 8 }, emptyState: { alignItems: "center", paddingVertical: 23, paddingHorizontal: 15, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, emptyIcon: { width: 42, height: 42, backgroundColor: C.mint, borderRadius: 15, alignItems: "center", justifyContent: "center" }, emptyGlyph: { color: C.forest, fontSize: 22 }, emptyTitle: { color: C.ink, fontWeight: "800", fontSize: 14, marginTop: 10, textAlign: "center" }, emptyDetail: { color: C.muted, fontSize: 11, marginTop: 5, textAlign: "center", writingDirection: "rtl", lineHeight: 17 },
  bottomNav: { flexDirection: "row-reverse", justifyContent: "space-around", paddingTop: 13, borderTopWidth: 1, borderTopColor: C.line, marginTop: 22 }, navItem: { alignItems: "center", gap: 3, minWidth: 70 }, navIcon: { color: "#9AA59D", fontSize: 19, fontWeight: "700" }, navLabel: { color: "#9AA59D", fontSize: 9, fontWeight: "700" }, navActive: { color: C.forest }, footer: { textAlign: "center", color: "#99A49C", fontSize: 9, paddingTop: 11, writingDirection: "rtl" },
  card: { backgroundColor: C.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: C.line, gap: 13 },
  liveMap: { height: 190, borderRadius: 20, overflow: "hidden" },
});
