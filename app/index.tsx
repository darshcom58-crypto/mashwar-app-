import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { Icon, COLORS, Field, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { useMashwarak } from "@/lib/mashwarak/store";

export default function LoginScreen() {
  const { user, hydrated, login } = useMashwarak();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (hydrated && user) router.replace("/(tabs)" as never);
  }, [hydrated, user]);

  const continueWithDetails = () => {
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    login({ name: name.trim() || "راكب مشوارك", phone: cleanPhone ? `+20${cleanPhone.replace(/^0+/, "")}` : undefined });
    router.replace("/(tabs)" as never);
  };
  const continueAsGuest = () => {
    login({ name: "ضيف مشوارك" });
    router.replace("/(tabs)" as never);
  };

  if (!hydrated || user) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg }}><ActivityIndicator color={COLORS.greenDark} /></View>;
  }

  return (
    <Page scroll={false} contentStyle={{ flexGrow: 1, justifyContent: "center", gap: 0 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ alignItems: "center", marginBottom: 34 }}>
          <View style={{ width: 86, height: 86, borderRadius: 28, backgroundColor: COLORS.ink, alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
            <Icon name="navigate" size={42} color={COLORS.green} />
          </View>
          <Text style={{ fontSize: 31, fontWeight: "900", color: COLORS.ink }}>مشوارك</Text>
          <Text style={{ color: COLORS.muted, fontSize: 14, marginTop: 6, textAlign: "center" }}>اتفق على أجرة مشوارك بكل وضوح</Text>
        </View>
        <View style={[styles.card, { padding: 18, gap: 15 }]}>
          <Text style={{ textAlign: "right", color: COLORS.ink, fontSize: 18, fontWeight: "800" }}>أهلًا بك</Text>
          <Text style={{ textAlign: "right", color: COLORS.muted, fontSize: 13, lineHeight: 20 }}>اكتب اسمك أو رقم هاتفك للمتابعة. هذه نسخة تجريبية ولا ترسل رمز تحقق.</Text>
          <Field label="الاسم" icon="person-outline" placeholder="مثال: مريم" value={name} onChangeText={setName} autoCapitalize="words" returnKeyType="next" />
          <Field label="رقم الهاتف المصري (اختياري)" icon="call-outline" placeholder="10xxxxxxxx" value={phone} onChangeText={(value) => setPhone(value.replace(/[^0-9]/g, "").slice(0, 11))} keyboardType="phone-pad" maxLength={11} />
          <PrimaryButton title="متابعة" icon="arrow-back" onPress={continueWithDetails} />
          <SecondaryButton title="الدخول للتجربة مباشرة" onPress={continueAsGuest} icon="flash-outline" />
        </View>
        <Text style={{ textAlign: "center", color: COLORS.muted, fontSize: 11, marginTop: 18, lineHeight: 18 }}>بالمتابعة، يمكنك استكشاف تجربة مشوارك التوضيحية. لا يتم التحقق من الرقم في هذه النسخة.</Text>
      </KeyboardAvoidingView>
    </Page>
  );
}
