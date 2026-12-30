import * as Network from "expo-network";
import React, { useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { COLORS } from "@/components/mashwarak/ui";

const CAIRO = { latitude: 30.0444, longitude: 31.2357 };

function localMapHtml(latitude: number, longitude: number): string {
  return `<!doctype html><html lang="ar"><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta charset="utf-8"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>*{box-sizing:border-box}html,body,#map{height:100%;width:100%;margin:0;font-family:Arial,sans-serif} .leaflet-control-attribution{font-size:9px!important}.pin{width:22px;height:22px;border-radius:50% 50% 50% 0;background:#a7d94a;border:3px solid #fff;box-shadow:0 2px 8px #18251d66;transform:rotate(-45deg)}.route-label{direction:rtl}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>const p=[${latitude},${longitude}];const map=L.map('map',{zoomControl:false,attributionControl:true,scrollWheelZoom:false,dragging:false}).setView(p,13);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);const icon=L.divIcon({className:'',html:'<div class="pin"></div>',iconSize:[24,24],iconAnchor:[12,22]});L.marker(p,{icon}).addTo(map);L.circle(p,{radius:650,color:'#a7d94a',fillColor:'#a7d94a',fillOpacity:.12,weight:1}).addTo(map);</script></body></html>`;
}

export function MapPanel({ coordinate }: { coordinate?: { latitude: number; longitude: number } }) {
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);
  const point = coordinate ?? CAIRO;
  useEffect(() => {
    let active = true;
    const update = (state: Network.NetworkState) => {
      if (active) setOffline(state.isConnected === false || state.isInternetReachable === false);
    };
    void Network.getNetworkStateAsync().then(update).catch(() => setOffline(false));
    const subscription = Network.addNetworkStateListener(update);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  const html = useMemo(() => localMapHtml(point.latitude, point.longitude), [point.latitude, point.longitude]);

  if (offline || failed || Platform.OS === "web") {
    return (
      <View style={styles.offlineMap}>
        <View style={styles.streetOne} /><View style={styles.streetTwo} /><View style={styles.streetThree} />
        <View style={styles.routeDash} /><View style={styles.mapPin}><Text style={styles.pinDot}>●</Text></View>
        <View style={styles.offlineLabel}><Text style={styles.offlineTitle}>{offline ? "الخريطة غير متصلة" : "معاينة مسارك"}</Text><Text style={styles.offlineSubtitle}>مخطط محلي توضيحي • وسط القاهرة</Text></View>
        <Text style={styles.attribution}>الخريطة التفصيلية: © OpenStreetMap contributors</Text>
      </View>
    );
  }
  return (
    <View style={styles.mapFrame}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        onError={() => setFailed(true)}
        onHttpError={(event) => { if (event.nativeEvent.statusCode >= 400) setFailed(true); }}
        style={styles.webView}
        accessibilityLabel="خريطة OpenStreetMap"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mapFrame: { height: 188, borderRadius: 20, overflow: "hidden", backgroundColor: "#e9eee4", borderWidth: 1, borderColor: COLORS.line },
  webView: { flex: 1, backgroundColor: "#e9eee4" },
  offlineMap: { height: 188, borderRadius: 20, overflow: "hidden", backgroundColor: "#eaf0e4", borderWidth: 1, borderColor: COLORS.line },
  streetOne: { position: "absolute", width: 420, height: 15, backgroundColor: "#fff", top: 62, left: -30, transform: [{ rotate: "-12deg" }] },
  streetTwo: { position: "absolute", width: 360, height: 11, backgroundColor: "#fff", top: 112, left: 16, transform: [{ rotate: "22deg" }] },
  streetThree: { position: "absolute", width: 12, height: 300, backgroundColor: "#fff", top: -60, right: 76, transform: [{ rotate: "22deg" }] },
  routeDash: { position: "absolute", top: 82, left: "38%", width: "24%", height: 3, backgroundColor: COLORS.greenDark, transform: [{ rotate: "-24deg" }] },
  mapPin: { position: "absolute", left: "34%", top: 68, width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.green, borderWidth: 3, borderColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  pinDot: { fontSize: 10, color: COLORS.ink },
  offlineLabel: { position: "absolute", right: 12, top: 12, backgroundColor: "#ffffffed", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  offlineTitle: { textAlign: "right", color: COLORS.ink, fontSize: 11, fontWeight: "800" },
  offlineSubtitle: { textAlign: "right", color: COLORS.muted, fontSize: 9, marginTop: 2 },
  attribution: { position: "absolute", left: 7, bottom: 6, color: "#596252", fontSize: 8 },
});
