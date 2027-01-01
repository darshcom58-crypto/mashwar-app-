import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "@/lib/theme-provider";

export const COLORS = {
  ink: "#F3F5F1", green: "#B9EF62", greenDark: "#8BC34A", bg: "#0B0D0B", white: "#151915",
  muted: "#9AA296", line: "#293028", soft: "#202B1D", danger: "#FF8276", amber: "#322B19",
};
const DARK = { ink: "#F3F5F1", green: "#B9EF62", greenDark: "#8BC34A", bg: "#0B0D0B", white: "#151915", muted: "#9AA296", line: "#293028", soft: "#202B1D", danger: "#FF8276", amber: "#322B19" };
const LIGHT = { ink: "#18251D", green: "#A7D94A", greenDark: "#416B27", bg: "#F6F8F3", white: "#FFFFFF", muted: "#788176", line: "#E6EAE1", soft: "#EDF3E7", danger: "#B5473B", amber: "#FFF4D9" };
export function applyThemeColors(isDark: boolean) { Object.assign(COLORS, isDark ? DARK : LIGHT); }

export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export function Icon({ name, size = 22, color = COLORS.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Page({ children, contentStyle, scroll = true }: { children: React.ReactNode; contentStyle?: ViewStyle; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const paddingTop = Math.max(insets.top, 12);
  const paddingBottom = Math.max(insets.bottom, 14);
  const content = scroll
    ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.pageContent, { paddingTop, paddingBottom }, contentStyle]}>{children}</ScrollView>
    : <View style={[styles.pageContent, { paddingTop, paddingBottom }, contentStyle]}>{children}</View>;
  return <View style={[styles.page, { backgroundColor: COLORS.bg }]}><View key={isDark ? "dark-page" : "light-page"} style={{ flex: 1 }}>{content}</View></View>;
}

export function AppHeader({ title, subtitle, onMenu }: { title: string; subtitle?: string; onMenu?: () => void }) {
  const { toggleTheme, isDark } = useAppTheme();
  return (
    <View style={styles.header}>
      {onMenu ? <Pressable onPress={onMenu} accessibilityLabel="فتح القائمة" style={styles.iconButton}><Icon name="menu" /></Pressable> : <Pressable onPress={() => router.back()} accessibilityLabel="رجوع" style={styles.iconButton}><Icon name="arrow-forward" /></Pressable>}
      <View style={styles.headerTitleWrap}><Text style={styles.headerTitle}>{title}</Text>{subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}</View>
      <Pressable onPress={toggleTheme} accessibilityLabel={isDark ? "التبديل إلى الوضع الأبيض" : "التبديل إلى الوضع الأسود"} style={styles.brandMark}><Icon name={isDark ? "sunny-outline" : "moon-outline"} color={COLORS.ink} size={19} /></Pressable>
    </View>
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { toggleTheme, isDark } = useAppTheme();
  return <Pressable onPress={toggleTheme} style={[styles.themeToggle, compact && { minHeight: 44 }]} accessibilityRole="button" accessibilityLabel={isDark ? "التبديل إلى الوضع الأبيض" : "التبديل إلى الوضع الأسود"}>
    <Icon name={isDark ? "sunny-outline" : "moon-outline"} size={19} color={COLORS.greenDark} />
    <Text style={styles.secondaryText}>{isDark ? "التبديل إلى الوضع الأبيض" : "التبديل إلى الوضع الأسود"}</Text>
  </Pressable>;
}

export function PrimaryButton({ title, onPress, icon, disabled, style }: { title: string; onPress: () => void; icon?: IconName; disabled?: boolean; style?: ViewStyle }) {
  return <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.primaryButton, disabled && styles.disabledButton, pressed && !disabled && styles.pressed, style]}>{icon ? <Icon name={icon} size={19} color={COLORS.ink} /> : null}<Text style={styles.primaryText}>{title}</Text></Pressable>;
}
export function SecondaryButton({ title, onPress, icon, style }: { title: string; onPress: () => void; icon?: IconName; style?: ViewStyle }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, style]}>{icon ? <Icon name={icon} size={18} color={COLORS.ink} /> : null}<Text style={styles.secondaryText}>{title}</Text></Pressable>;
}
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionTitleRow}>{action ? <Pressable onPress={onAction}><Text style={styles.linkText}>{action}</Text></Pressable> : <View />}<Text style={styles.sectionTitle}>{title}</Text></View>;
}
export function Field({ label, icon, ...props }: TextInputProps & { label: string; icon?: IconName }) {
  return <View style={styles.fieldWrap}><Text style={styles.fieldLabel}>{label}</Text><View style={styles.inputFrame}>{icon ? <Icon name={icon} size={19} color={COLORS.muted} /> : null}<TextInput placeholderTextColor={COLORS.muted} {...props} style={[styles.input, props.style]} textAlign="right" /></View></View>;
}
export function Chip({ title, selected, onPress, icon }: { title: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  return <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>{icon ? <Icon name={icon} size={16} color={selected ? COLORS.ink : COLORS.muted} /> : null}<Text style={[styles.chipText, selected && styles.chipTextSelected]}>{title}</Text></Pressable>;
}
export function DemoBanner({ message }: { message: string }) {
  return <View style={styles.demoBanner}><Icon name="information-circle" size={18} color={COLORS.greenDark} /><Text style={styles.demoBannerText}>{message}</Text></View>;
}

function createStyles() {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: COLORS.bg }, pageContent: { paddingHorizontal: 20, gap: 18 },
    header: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 }, headerTitleWrap: { flex: 1, alignItems: "flex-end" },
    headerTitle: { fontSize: 21, fontWeight: "800", color: COLORS.ink, textAlign: "right" }, headerSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 3, textAlign: "right" },
    brandMark: { height: 42, width: 42, borderRadius: 14, backgroundColor: COLORS.green, alignItems: "center", justifyContent: "center" },
    iconButton: { height: 42, width: 42, borderRadius: 14, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center" },
    themeToggle: { minHeight: 49, paddingHorizontal: 14, borderRadius: 15, backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 9 },
    roleCard: { flex: 1, minHeight: 124, borderRadius: 19, padding: 14, gap: 7, alignItems: "flex-end", justifyContent: "center", backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
    roleCardSelected: { backgroundColor: COLORS.soft, borderColor: COLORS.green },
    photoPicker: { minHeight: 82, borderRadius: 16, padding: 10, flexDirection: "row-reverse", alignItems: "center", gap: 11, backgroundColor: COLORS.bg, borderWidth: 1 },
    primaryButton: { backgroundColor: COLORS.green, minHeight: 52, paddingHorizontal: 18, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
    primaryText: { color: COLORS.ink, fontSize: 15, fontWeight: "800" }, secondaryButton: { minHeight: 48, paddingHorizontal: 16, borderRadius: 15, backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    secondaryText: { color: COLORS.ink, fontSize: 14, fontWeight: "700" }, disabledButton: { opacity: 0.5 }, pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
    sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: -8 }, sectionTitle: { color: COLORS.ink, fontSize: 17, fontWeight: "800", textAlign: "right" },
    linkText: { color: COLORS.greenDark, fontSize: 13, fontWeight: "700" }, fieldWrap: { gap: 7 }, fieldLabel: { fontSize: 13, color: COLORS.ink, fontWeight: "700", textAlign: "right" },
    inputFrame: { minHeight: 50, backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, flexDirection: "row-reverse", alignItems: "center", gap: 8 },
    input: { flex: 1, minHeight: 48, color: COLORS.ink, fontSize: 14, textAlign: "right", paddingVertical: 8 },
    chip: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 14, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.white },
    chipSelected: { borderColor: COLORS.green, backgroundColor: COLORS.soft }, chipText: { color: COLORS.muted, fontSize: 13, fontWeight: "700" }, chipTextSelected: { color: COLORS.ink },
    demoBanner: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: COLORS.amber, borderColor: COLORS.line, borderWidth: 1 },
    demoBannerText: { flex: 1, fontSize: 12, color: COLORS.ink, textAlign: "right", lineHeight: 18 },
    card: { backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, borderRadius: 20, padding: 15, gap: 11 },
    row: { flexDirection: "row-reverse", alignItems: "center", gap: 10 }, rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },
    muted: { color: COLORS.muted, fontSize: 12, textAlign: "right" }, body: { color: COLORS.ink, fontSize: 14, textAlign: "right", lineHeight: 21 }, price: { color: COLORS.ink, fontSize: 22, fontWeight: "900", textAlign: "right" },
    tag: { backgroundColor: COLORS.soft, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 }, tagText: { color: COLORS.greenDark, fontSize: 11, fontWeight: "800" },
  });
}
export const styles = new Proxy({} as ReturnType<typeof createStyles>, { get: (_target, key: string | symbol) => createStyles()[key as keyof ReturnType<typeof createStyles>] });
