import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Icon, COLORS, Field, Page, PrimaryButton, SecondaryButton, styles } from "@/components/mashwarak/ui";
import { useMashwarak } from "@/lib/mashwarak/store";
import { getBackendStatus, saveUserProfile } from "@/lib/mashwarak/supabase";
import type { UserProfile } from "@/lib/mashwarak/domain";

const toLatinDigits = (value: string) => value.replace(/[٠-٩۰-۹]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10));

export default function LoginScreen() {
  const params = useLocalSearchParams<{ edit?: string }>();
  const editing = params.edit === "1";
  const { user, hydrated, startupMessage, login, setBackendStatus } = useMashwarak();
  const [role, setRole] = useState<UserProfile["role"] | null>(null);
  const [name, setName] = useState<string | undefined>();
  const [phone, setPhone] = useState<string | undefined>();
  const [avatarUri, setAvatarUri] = useState<string | undefined>();
  const [roleStepDone, setRoleStepDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const currentRole = role ?? (editing ? user?.role ?? null : null);
  const currentName = name ?? (editing ? user?.name ?? "" : "");
  const currentPhone = phone ?? (editing ? user?.phone ?? "" : "");
  const currentAvatarUri = avatarUri ?? (editing ? user?.avatarUri : undefined);

  useEffect(() => {
    if (hydrated && user && !editing) router.replace("/(tabs)" as never);
  }, [editing, hydrated, user]);

  const phoneDigits = useMemo(() => toLatinDigits(currentPhone).replace(/[^0-9]/g, "").slice(0, 11), [currentPhone]);

  const choosePhoto = async (source: "gallery" | "camera") => {
    try {
      const permission = source === "gallery"
        ? await ImagePicker.requestMediaLibraryPermissionsAsync()
        : await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("إذن الصورة", source === "gallery" ? "اسمح لمشوارك بالوصول إلى الصور لاختيار صورة شخصية." : "اسمح لمشوارك باستخدام الكاميرا لالتقاط صورة شخصية.");
        return;
      }
      const result = source === "gallery"
        ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.82 })
        : await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.82 });
      if (!result.canceled && result.assets[0]?.uri) setAvatarUri(result.assets[0].uri);
    } catch {
      Alert.alert("تعذر اختيار الصورة", "لم نتمكن من فتح الكاميرا أو المعرض. حاول مرة أخرى.");
    }
  };

  const askPhotoSource = () => Alert.alert("الصورة الشخصية", "اختر طريقة إضافة الصورة", [
    { text: "المعرض", onPress: () => { void choosePhoto("gallery"); } },
    { text: "الكاميرا", onPress: () => { void choosePhoto("camera"); } },
    { text: "إلغاء", style: "cancel" },
  ]);

  const submit = async () => {
    setFormError("");
    const cleanName = currentName.trim().replace(/\s+/g, " ");
    if (!currentRole) { setFormError("اختر نوع الحساب أولاً."); return; }
    if (cleanName.split(" ").length < 2 || cleanName.length < 5) { setFormError("اكتب الاسم بالكامل، الاسم الأول واسم العائلة على الأقل."); return; }
    if (!/^01\d{9}$/.test(phoneDigits)) { setFormError("أدخل رقم هاتف مصري صحيحاً من 11 رقماً يبدأ بـ 01."); return; }
    if (currentRole === "driver" && !currentAvatarUri) { setFormError("الصورة الشخصية إلزامية للسائق. أضف صورة قبل إكمال التسجيل."); return; }
    const profile: UserProfile = { name: cleanName, phone: phoneDigits, role: currentRole, avatarUri: currentAvatarUri };
    setSaving(true);
    try {
      try { await saveUserProfile(profile); }
      catch {
        setBackendStatus(getBackendStatus());
      }
      login(profile);
      router.replace(editing ? "/(tabs)/profile" as never : "/(tabs)" as never);
    } finally {
      setSaving(false);
    }
  };

  if (!hydrated || (user && !editing) || (editing && !user)) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg }}><ActivityIndicator color={COLORS.green} /></View>;
  }

  return (
    <Page contentStyle={{ flexGrow: 1, justifyContent: "center", gap: 17, paddingBottom: 32 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ gap: 17 }}>
        <View style={{ alignItems: "center", marginBottom: 4 }}>
          <View style={{ width: 78, height: 78, borderRadius: 25, backgroundColor: COLORS.green, alignItems: "center", justifyContent: "center", marginBottom: 14 }}><Icon name="navigate" size={39} color={COLORS.bg} /></View>
          <Text style={{ fontSize: 30, fontWeight: "900", color: COLORS.ink }}>مشوارك</Text>
          <Text style={{ color: COLORS.muted, fontSize: 13, marginTop: 6, textAlign: "center" }}>{editing ? "حدّث بيانات حسابك" : "مشوارك يبدأ باختيار دورك"}</Text>
        </View>

        {!currentRole || editing ? <>
          <Text style={{ color: COLORS.ink, fontSize: 16, fontWeight: "800", textAlign: "right" }}>اختر نوع الحساب</Text>
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            <Pressable onPress={() => setRole("rider")} style={[styles.roleCard, currentRole === "rider" && styles.roleCardSelected]}>
              <Icon name="person" size={26} color={currentRole === "rider" ? COLORS.green : COLORS.muted} />
              <Text style={{ color: COLORS.ink, fontSize: 14, fontWeight: "800", textAlign: "right" }}>راكب</Text>
              <Text style={{ color: COLORS.muted, fontSize: 11, textAlign: "right" }}>أريد طلب مشوار</Text>
            </Pressable>
            <Pressable onPress={() => setRole("driver")} style={[styles.roleCard, currentRole === "driver" && styles.roleCardSelected]}>
              <Icon name="car-sport" size={26} color={currentRole === "driver" ? COLORS.green : COLORS.muted} />
              <Text style={{ color: COLORS.ink, fontSize: 14, fontWeight: "800", textAlign: "right" }}>سائق</Text>
              <Text style={{ color: COLORS.muted, fontSize: 11, textAlign: "right" }}>أريد استقبال الطلبات</Text>
            </Pressable>
          </View>
          {!editing && currentRole ? <PrimaryButton title="متابعة بيانات التسجيل" icon="arrow-back" onPress={() => { setRoleStepDone(true); setFormError(""); }} /> : null}
        </> : null}

        {currentRole && (editing || roleStepDone) ? <View style={[styles.card, { padding: 17, gap: 14 }]}>
          <View style={styles.rowBetween}><Text style={{ color: COLORS.ink, fontSize: 17, fontWeight: "800" }}>بيانات التسجيل</Text><Pressable onPress={() => editing ? router.back() : setRole(null)}><Text style={{ color: COLORS.green, fontSize: 12, fontWeight: "700" }}>{editing ? "رجوع" : "تغيير الدور"}</Text></Pressable></View>
          <Field label="الاسم بالكامل" icon="person-outline" placeholder="مثال: أحمد محمد علي" value={currentName} onChangeText={setName} autoCapitalize="words" returnKeyType="next" />
          <Field label="رقم الهاتف المصري (إجباري)" icon="call-outline" placeholder="01xxxxxxxxx" value={phoneDigits} onChangeText={(value) => setPhone(toLatinDigits(value).replace(/[^0-9]/g, "").slice(0, 11))} keyboardType="phone-pad" maxLength={11} />
          <View style={{ gap: 8 }}>
            <Text style={styles.fieldLabel}>الصورة الشخصية {currentRole === "driver" ? "(إجبارية للسائق)" : "(اختيارية للراكب)"}</Text>
            <Pressable onPress={askPhotoSource} style={[styles.photoPicker, { borderColor: currentRole === "driver" && !currentAvatarUri ? COLORS.green : COLORS.line }]}>
              {currentAvatarUri ? <Image source={{ uri: currentAvatarUri }} style={{ width: 62, height: 62, borderRadius: 21 }} /> : <View style={{ width: 62, height: 62, borderRadius: 21, backgroundColor: COLORS.soft, alignItems: "center", justifyContent: "center" }}><Icon name="camera-outline" size={25} color={COLORS.green} /></View>}
              <View style={{ flex: 1, alignItems: "flex-end", gap: 4 }}><Text style={{ color: COLORS.ink, fontSize: 13, fontWeight: "800" }}>{currentAvatarUri ? "تغيير الصورة" : "إضافة صورة شخصية"}</Text><Text style={styles.muted}>اختر صورة من المعرض أو التقطها بالكاميرا</Text></View>
              <Icon name="image-outline" size={20} color={COLORS.green} />
            </Pressable>
            {currentRole === "driver" && !currentAvatarUri ? <Text style={{ color: COLORS.green, fontSize: 11, textAlign: "right" }}>لن تتمكن من استقبال الطلبات دون صورة شخصية.</Text> : null}
          </View>
          {formError ? <Text accessibilityRole="alert" style={{ color: COLORS.danger, textAlign: "right", fontSize: 12, lineHeight: 19 }}>{formError}</Text> : null}
          <PrimaryButton title={saving ? "جارٍ حفظ البيانات..." : editing ? "حفظ التعديلات" : "إنشاء الحساب والمتابعة"} icon={saving ? undefined : "checkmark-circle-outline"} disabled={saving} onPress={() => { void submit(); }} />
          <Text style={{ color: COLORS.muted, fontSize: 10, textAlign: "center", lineHeight: 16 }}>سيتم حفظ بياناتك على هذا الجهاز ومزامنتها مع Supabase عند توفر الاتصال.</Text>
        </View> : null}
        {startupMessage ? <Text accessibilityRole="alert" style={{ color: COLORS.danger, textAlign: "center", fontSize: 12, lineHeight: 19 }}>{startupMessage}</Text> : null}
        {!currentRole && !editing ? <Text style={{ color: COLORS.muted, textAlign: "center", fontSize: 11, lineHeight: 18 }}>اختر دورك أولاً؛ واجهة التطبيق ستُخصص حسب حسابك.</Text> : null}
        {editing && currentRole ? <SecondaryButton title="إلغاء التعديل" icon="close-outline" onPress={() => router.back()} /> : null}
      </KeyboardAvoidingView>
    </Page>
  );
}
