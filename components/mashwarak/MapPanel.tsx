import * as Network from "expo-network";
import React, { useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { COLORS } from "@/components/mashwarak/ui";
import { useAppTheme } from "@/lib/theme-provider";

const CAIRO = { latitude: 30.0444, longitude: 31.2357 };

function localMapHtml(latitude: number, longitude: number, isDark: boolean): string {
  const tileTheme = isDark ? ".leaflet-tile{filter:invert(.86) hue-rotate(180deg) brightness(.82) contrast(.92)}" : "";
  const mapBg = isDark ? "#0b0d0b" : "#f6f8f3";
  const pinBorder = isDark ? "#151915" : "#ffffff";
  return `<!doctype html><html lang="ar"><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta charset="utf-8"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>*{box-sizing:border-box}html,body,#map{height:100%;width:100%;margin:0;font-family:Arial,sans-serif;background:${mapBg}}${tileTheme}.leaflet-control-attribution{font-size:9px!important}.pin{width:22px;height:22px;border-radius:50% 50% 50% 0;background:#b9ef62;border:3px solid ${pinBorder};box-shadow:0 2px 8px #18251d66;transform:rotate(-45deg)}.route-label{direction:rtl}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>const p=[${latitude},${longitude}];const map=L.map('map',{zoomControl:false,attributionControl:true,scrollWheelZoom:false,dragging:false}).setView(p,13);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);const icon=L.divIcon({className:'',html:'<div class="pin"></div>',iconSize:[24,24],iconAnchor:[12,22]});L.marker(p,{icon}).addTo(map);L.circle(p,{radius:650,color:'#b9ef62',fillColor:'#b9ef62',fillOpacity:.12,weight:1}).addTo(map);</script></body></html>`;
}

export function MapPanel({ coordinate }: { coordinate?: { latitude: number; longitude: number } }) {
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);
  const { isDark } = useAppTheme();
  const s = makeStyles();
  const point = coordinate ?? CAIRO;
  useEffect(() => {
    let active = true;
    const update = (state: Network.NetworkState) => { if (active) setOffline(state.isConnected === false || state.isInternetReachable === false); };
    void Network.getNetworkStateAsync().then(update).catch(() => setOffline(false));
    const subscription = Network.addNetworkStateListener(update);
    return () => { active = false; subscription.remove(); };
  }, []);
  const html = useMemo(() => localMapHtml(point.latitude, point.longitude, isDark), [point.latitude, point.longitude, isDark]);

  if (offline || failed || Platform.OS === "web") {
    return <View style={s.offlineMap}>
      <View style={s.streetOne} /><View style={s.streetTwo} /><View style={s.streetThree} />
      <View style={s.routeDash} /><View style={s.mapPin}><Text style={s.pinDot}>●</Text></View>
      <View style={s.offlineLabel}><Text style={s.offlineTitle}>{offline ? "الخريطة غير متصلة" : "معاينة مسارك"}</Text><Text style={s.offlineSubtitle}>مخطط محلي توضيحي • وسط القاهرة</Text></View>
      <Text style={s.attribution}>الخريطة التفصيلية: © OpenStreetMap contributors</Text>
    </View>;
  }
  return <View style={s.mapFrame}><WebView originWhitelist={["*"]} source={{ html }} javaScriptEnabled domStorageEnabled scrollEnabled={false} onError={() => setFailed(true)} onHttpError={(event) => { if (event.nativeEvent.statusCode >= 400) setFailed(true); }} style={s.webView} accessibilityLabel="خريطة OpenStreetMap" /></View>;
}

function makeStyles() {
  const light = COLORS.bg === "#F6F8F3";
  const street = light ? "#FFFFFF" : "#222820";
  return StyleSheet.create({
    mapFrame: { height: 188, borderRadius: 20, overflow: "hidden", backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.line },
    webView: { flex: 1, backgroundColor: COLORS.bg },
    offlineMap: { height: 188, borderRadius: 20, overflow: "hidden", backgroundColor: light ? "#eaf0e4" : "#151915", borderWidth: 1, borderColor: COLORS.line },
    streetOne: { position: "absolute", width: 420, height: 15, backgroundColor: street, top: 62, left: -30, transform: [{ rotate: "-12deg" }] },
    streetTwo: { position: "absolute", width: 360, height: 11, backgroundColor: street, top: 112, left: 16, transform: [{ rotate: "22deg" }] },
    streetThree: { position: "absolute", width: 12, height: 300, backgroundColor: street, top: -60, right: 76, transform: [{ rotate: "22deg" }] },
    routeDash: { position: "absolute", top: 82, left: "38%", width: "24%", height: 3, backgroundColor: COLORS.greenDark, transform: [{ rotate: "-24deg" }] },
    mapPin: { position: "absolute", left: "34%", top: 68, width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.green, borderWidth: 3, borderColor: COLORS.white, alignItems: "center", justifyContent: "center" },
    pinDot: { fontSize: 10, color: COLORS.ink },
    offlineLabel: { position: "absolute", right: 12, top: 12, backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
    offlineTitle: { textAlign: "right", color: COLORS.ink, fontSize: 11, fontWeight: "800" },
    offlineSubtitle: { textAlign: "right", color: COLORS.muted, fontSize: 9, marginTop: 2 },
    attribution: { position: "absolute", left: 7, bottom: 6, color: COLORS.muted, fontSize: 8 },
  });
}
