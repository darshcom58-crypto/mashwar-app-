import React from "react";
import { FeatureInfoPage } from "@/components/mashwarak/FeatureInfoPage";
export default function SafetyScreen() {
  return <FeatureInfoPage title="السلامة" subtitle="نصائح لرحلة أكثر أمانًا" rows={[
    { title: "تحقق من بيانات السائق", description: "طابق اسم السائق والمركبة الظاهرين في التطبيق قبل بدء الرحلة.", icon: "person-circle-outline" },
    { title: "شارك تفاصيل رحلتك", description: "أخبر شخصًا تثق به بوجهتك ووقت الوصول المتوقع.", icon: "share-social-outline" },
    { title: "خدمة تجريبية", description: "لا يتصل هذا الإصدار بخدمات طوارئ أو مشاركة موقع حيّة. استخدم أرقام الطوارئ المحلية عند الحاجة.", icon: "warning-outline" },
  ]} />;
}
