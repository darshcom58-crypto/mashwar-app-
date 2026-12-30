import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const COLORS = {
  ink: "#18251D",
  green: "#A7D94A",
  greenDark: "#416B27",
  bg: "#F6F8F3",
  white: "#FFFFFF",
  muted: "#788176",
  line: "#E6EAE1",
  soft: "#EDF3E7",
  danger: "#B5473B",
  amber: "#FFF4D9",
};

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function Icon({ name, size = 22, color = COLORS.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Page({ children, contentStyle, scroll = true }: { children: React.ReactNode; contentStyle?: ViewStyle; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const paddingTop = Math.max(insets.top, 12);
  const paddingBottom = Math.max(insets.bottom, 14);
  return (
    <View style={styles.page}>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.pageContent, { paddingTop, paddingBottom }, contentStyle]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.pageContent, { paddingTop, paddingBottom }, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

export function AppHeader({ title, subtitle, onMenu }: { title: string; subtitle?: string; onMenu?: () => void }) {
  return (
    <View style={styles.header}>
      {onMenu ? (
        <Pressable onPress={onMenu} accessibilityLabel="فتح القائمة" style={styles.iconButton}>
          <Icon name="menu" />
        </Pressable>
      ) : (
        <Pressable onPress={() => router.back()} accessibilityLabel="رجوع" style={styles.iconButton}>
          <Icon name="arrow-forward" />
        </Pressable>
      )}
      <View style={styles.headerTitleWrap}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.brandMark}><Icon name="navigate" color={COLORS.ink} size={19} /></View>
    </View>
  );
}

export function PrimaryButton({ title, onPress, icon, disabled, style }: { title: string; onPress: () => void; icon?: IconName; disabled?: boolean; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.primaryButton, disabled && styles.disabledButton, pressed && !disabled && styles.pressed, style]}>
      {icon ? <Icon name={icon} size={19} color={COLORS.ink} /> : null}
      <Text style={styles.primaryText}>{title}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ title, onPress, icon, style }: { title: string; onPress: () => void; icon?: IconName; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, style]}>
      {icon ? <Icon name={icon} size={18} color={COLORS.ink} /> : null}
      <Text style={styles.secondaryText}>{title}</Text>
    </Pressable>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionTitleRow}>
      {action ? <Pressable onPress={onAction}><Text style={styles.linkText}>{action}</Text></Pressable> : <View />}
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

export function Field({ label, icon, ...props }: TextInputProps & { label: string; icon?: IconName }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputFrame}>
        {icon ? <Icon name={icon} size={19} color={COLORS.muted} /> : null}
        <TextInput placeholderTextColor="#98A093" {...props} style={[styles.input, props.style]} textAlign="right" />
      </View>
    </View>
  );
}

export function Chip({ title, selected, onPress, icon }: { title: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      {icon ? <Icon name={icon} size={16} color={selected ? COLORS.ink : COLORS.muted} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{title}</Text>
    </Pressable>
  );
}

export function DemoBanner({ message }: { message: string }) {
  return (
    <View style={styles.demoBanner}>
      <Icon name="information-circle" size={18} color="#725414" />
      <Text style={styles.demoBannerText}>{message}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.bg },
  pageContent: { paddingHorizontal: 20, gap: 18 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  headerTitleWrap: { flex: 1, alignItems: "flex-end" },
  headerTitle: { fontSize: 21, fontWeight: "800", color: COLORS.ink, textAlign: "right" },
  headerSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 3, textAlign: "right" },
  brandMark: { height: 42, width: 42, borderRadius: 14, backgroundColor: COLORS.green, alignItems: "center", justifyContent: "center" },
  iconButton: { height: 42, width: 42, borderRadius: 14, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center" },
  primaryButton: { backgroundColor: COLORS.green, minHeight: 52, paddingHorizontal: 18, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  primaryText: { color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  secondaryButton: { minHeight: 48, paddingHorizontal: 16, borderRadius: 15, backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  secondaryText: { color: COLORS.ink, fontSize: 14, fontWeight: "700" },
  disabledButton: { opacity: 0.5 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: -8 },
  sectionTitle: { color: COLORS.ink, fontSize: 17, fontWeight: "800", textAlign: "right" },
  linkText: { color: COLORS.greenDark, fontSize: 13, fontWeight: "700" },
  fieldWrap: { gap: 7 },
  fieldLabel: { fontSize: 13, color: COLORS.ink, fontWeight: "700", textAlign: "right" },
  inputFrame: { minHeight: 50, backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  input: { flex: 1, minHeight: 48, color: COLORS.ink, fontSize: 14, textAlign: "right", paddingVertical: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 14, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.white },
  chipSelected: { borderColor: COLORS.green, backgroundColor: "#F0F8E2" },
  chipText: { color: COLORS.muted, fontSize: 13, fontWeight: "700" },
  chipTextSelected: { color: COLORS.ink },
  demoBanner: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: COLORS.amber, borderColor: "#F3E4B6", borderWidth: 1 },
  demoBannerText: { flex: 1, fontSize: 12, color: "#725414", textAlign: "right", lineHeight: 18 },
  card: { backgroundColor: COLORS.white, borderColor: COLORS.line, borderWidth: 1, borderRadius: 20, padding: 15, gap: 11 },
  row: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },
  muted: { color: COLORS.muted, fontSize: 12, textAlign: "right" },
  body: { color: COLORS.ink, fontSize: 14, textAlign: "right", lineHeight: 21 },
  price: { color: COLORS.ink, fontSize: 22, fontWeight: "900", textAlign: "right" },
  tag: { backgroundColor: COLORS.soft, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 },
  tagText: { color: COLORS.greenDark, fontSize: 11, fontWeight: "800" },
});
