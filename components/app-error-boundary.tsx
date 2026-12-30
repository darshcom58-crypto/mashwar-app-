import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = { children: React.ReactNode };
type State = { failed: boolean };

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("Mashwarak screen error:", error.message);
  }

  private retry = () => this.setState({ failed: false });

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.screen}>
        <Text style={styles.mark}>!</Text>
        <Text style={styles.title}>حصلت مشكلة في فتح الشاشة</Text>
        <Text style={styles.detail}>بيانات الرحلات لا تُحذف. أعد المحاولة، أو أغلق التطبيق وافتحه إذا استمرت المشكلة.</Text>
        <Pressable accessibilityRole="button" onPress={this.retry} style={styles.button}>
          <Text style={styles.buttonText}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#071A15" },
  mark: { width: 54, height: 54, borderRadius: 18, overflow: "hidden", textAlign: "center", textAlignVertical: "center", color: "#C7F36A", backgroundColor: "#123B2F", fontSize: 29, fontWeight: "900" },
  title: { color: "#FFFFFF", fontSize: 21, fontWeight: "900", marginTop: 18, textAlign: "center", writingDirection: "rtl" },
  detail: { color: "#C1CEC7", fontSize: 13, lineHeight: 22, marginTop: 9, textAlign: "center", writingDirection: "rtl" },
  button: { marginTop: 22, minWidth: 190, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 22, backgroundColor: "#C7F36A", alignItems: "center" },
  buttonText: { color: "#10251E", fontWeight: "900", fontSize: 14 },
});
