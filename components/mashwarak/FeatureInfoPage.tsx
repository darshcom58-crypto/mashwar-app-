import React from "react";
import { Text, View } from "react-native";
import { AppHeader, COLORS, Icon, Page, styles } from "@/components/mashwarak/ui";

export type InfoRow = { title: string; description: string; icon: string };
export function FeatureInfoPage({ title, subtitle, rows }: { title: string; subtitle: string; rows: InfoRow[] }) {
  return (
    <Page contentStyle={{ gap: 16 }}>
      <AppHeader title={title} subtitle={subtitle} />
      <View style={{ height: 105, borderRadius: 22, backgroundColor: COLORS.ink, alignItems: "center", justifyContent: "center" }}><Icon name="navigate" size={43} color={COLORS.green} /></View>
      {rows.map((row) => <View key={row.title} style={styles.card}><View style={styles.row}><View style={{ flex: 1, alignItems: "flex-end", gap: 5 }}><Text style={{ color: COLORS.ink, fontSize: 15, fontWeight: "800", textAlign: "right" }}>{row.title}</Text><Text style={[styles.muted, { lineHeight: 19 }]}>{row.description}</Text></View><Icon name={row.icon as never} color={COLORS.greenDark} size={22} /></View></View>)}
      <Text style={[styles.muted, { textAlign: "center", marginTop: 4 }]}>هذه معلومات توضيحية ضمن النسخة التجريبية.</Text>
    </Page>
  );
}
