import React from "react";
import { FeatureInfoPage } from "@/components/mashwarak/FeatureInfoPage";
import { useMashwarak } from "@/lib/mashwarak/store";
export default function SettingsScreen() {
  const { backend } = useMashwarak();
  return <FeatureInfoPage title="الإعدادات" subtitle="تفضيلات مشوارك" rows={[
    { title: "لغة التطبيق", description: "العربية — اتجاه العرض من اليمين إلى اليسار.", icon: "language-outline" },
    { title: "الموقع", description: "يُطلب إذن الموقع عند اختيار «استخدم موقعي الحالي» فقط.", icon: "location-outline" },
    { title: "المزامنة", description: backend.mode === "ready" ? backend.message : "وضع التجربة المحلي يعمل دون إعداد مفاتيح Supabase.", icon: "sync-outline" },
  ]} />;
}
