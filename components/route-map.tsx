import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import type { MapPoint } from "@/hooks/use-mashwar-state";

const GREEN = "#16745A";
const MAP_HTML = (pickup: MapPoint, destination: MapPoint) => {
  const payload = JSON.stringify({ pickup, destination }).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;margin:0;font-family:Arial;background:#f2f1eb}.tag{background:#fff;border:0;border-radius:12px;padding:4px 7px;color:#18352d;font-weight:700;box-shadow:0 2px 8px #3333}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>const p=${payload};if(window.L){const map=L.map('map',{zoomControl:false}).setView([p.pickup.lat,p.pickup.lon],14);let tilesLoaded=false;const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});tiles.on('tileload',()=>tilesLoaded=true);tiles.addTo(map);setTimeout(()=>{if(!tilesLoaded)window.ReactNativeWebView.postMessage('offline')},8000);let a=L.marker([p.pickup.lat,p.pickup.lon]).addTo(map).bindTooltip('الانطلاق',{permanent:true,direction:'top',className:'tag'});let b=L.marker([p.destination.lat,p.destination.lon]).addTo(map).bindTooltip('الوصول',{permanent:true,direction:'top',className:'tag'});let line=L.polyline([[p.pickup.lat,p.pickup.lon],[p.destination.lat,p.destination.lon]],{color:'#16745A',weight:4,dashArray:'7 8'}).addTo(map);map.fitBounds(line.getBounds().pad(.35));map.on('click',e=>{window.ReactNativeWebView.postMessage(JSON.stringify({lat:e.latlng.lat,lon:e.latlng.lng}));});setTimeout(()=>window.ReactNativeWebView.postMessage('ready'),250)}else{setTimeout(()=>window.ReactNativeWebView.postMessage('offline'),5000)}</script></body></html>`;
};

type Props = { pickup: MapPoint; destination: MapPoint; pointToSelect: "pickup" | "destination"; onSelect: (point: MapPoint) => void };

function OfflineMap({ pointToSelect, onSelect }: Pick<Props, "pointToSelect" | "onSelect">) {
  const spots = [
    { x: 0.18, y: 0.74, name: "ميدان التحرير", lat: 30.0444, lon: 31.2357 },
    { x: 0.79, y: 0.28, name: "وسط البلد", lat: 30.0521, lon: 31.2382 },
    { x: 0.58, y: 0.76, name: "قصر النيل", lat: 30.0393, lon: 31.2311 },
    { x: 0.31, y: 0.25, name: "الزمالك", lat: 30.0618, lon: 31.2194 },
  ];
  return <View style={styles.offlineMap}>
    <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none">
      <Rect width="400" height="220" fill="#eaf0e8" />
      <Path d="M-10 40 C80 55 110 20 185 54 S315 80 420 35 M-15 158 C74 119 145 180 221 141 S341 112 420 171 M82 -10 C112 60 63 121 114 236 M280 -10 C244 58 311 124 277 235 M10 108 L397 104" stroke="#fff" strokeWidth="13" fill="none" />
      <Path d="M-10 40 C80 55 110 20 185 54 S315 80 420 35 M-15 158 C74 119 145 180 221 141 S341 112 420 171" stroke="#d5ded3" strokeWidth="1.5" fill="none" />
      {spots.map((spot, index) => <Circle key={index} cx={spot.x * 400} cy={spot.y * 220} r={index === 0 ? 10 : 8} fill={index === 0 ? GREEN : "#f1b94e"} stroke="#fff" strokeWidth="3" />)}
    </Svg>
    <View style={styles.spotButtons}>{spots.map((spot) => <Pressable key={spot.name} onPress={() => onSelect({ name: spot.name, lat: spot.lat, lon: spot.lon })} style={styles.spotChip}><Text style={styles.spotText}>{spot.name}</Text></Pressable>)}</View>
    <View style={styles.offlineBadge}><Text style={styles.offlineBadgeText}>خريطة محلية • بلا اتصال</Text></View>
  </View>;
}

export function RouteMap(props: Props) {
  const [offline, setOffline] = useState(Platform.OS === "web");
  const html = useMemo(() => MAP_HTML(props.pickup, props.destination), [props.pickup, props.destination]);
  if (Platform.OS !== "web" && !offline) {
    // Native import is kept dynamic so web preview remains independent from WebView's native module.
    const NativeWebView = require("react-native-webview").WebView as typeof import("react-native-webview").WebView;
    return <View style={styles.mapFrame}><NativeWebView source={{ html, baseUrl: "https://www.openstreetmap.org" }} originWhitelist={["*"]} javaScriptEnabled domStorageEnabled onMessage={(event: { nativeEvent: { data: string } }) => {
      if (event.nativeEvent.data === "offline") { setOffline(true); return; }
      if (event.nativeEvent.data === "ready") return;
      try {
        const coordinates = JSON.parse(event.nativeEvent.data) as { lat: number; lon: number };
        props.onSelect({ name: props.pointToSelect === "pickup" ? "نقطة انطلاق على الخريطة" : "وجهة على الخريطة", ...coordinates });
      } catch { setOffline(true); }
    }} onError={() => setOffline(true)} onHttpError={() => setOffline(true)} style={styles.webMap} />
    <Text style={styles.attribution}>© OpenStreetMap contributors</Text></View>;
  }
  return <View style={styles.mapFrame}><OfflineMap pointToSelect={props.pointToSelect} onSelect={props.onSelect} /><Text style={styles.attribution}>اختر نقطة مقترحة • يتطلب وضع الخريطة المباشر اتصالًا</Text></View>;
}

const styles = StyleSheet.create({
  mapFrame: { height: 220, overflow: "hidden", borderRadius: 22, backgroundColor: "#eaf0e8", borderWidth: 1, borderColor: "#e2e9e1" },
  webMap: { flex: 1, backgroundColor: "#eaf0e8" },
  offlineMap: { flex: 1, position: "relative" },
  spotButtons: { position: "absolute", left: 8, right: 8, bottom: 14, flexDirection: "row-reverse", gap: 6, justifyContent: "center", flexWrap: "wrap" },
  spotChip: { backgroundColor: "#fff", paddingHorizontal: 9, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: "#dce6dc" },
  spotText: { color: "#25433a", fontSize: 11, fontWeight: "700" },
  offlineBadge: { position: "absolute", top: 10, right: 10, backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  offlineBadgeText: { color: "#536b60", fontSize: 10, fontWeight: "700" },
  attribution: { position: "absolute", left: 8, bottom: 3, color: "#708078", fontSize: 8, backgroundColor: "#ffffffe8", paddingHorizontal: 4 },
});
