import React from "react";
import { FeatureInfoPage } from "@/components/mashwarak/FeatureInfoPage";
export default function SupportScreen() {
  return <FeatureInfoPage title="الدعم" subtitle="مساعدة استخدام مشوارك" rows={[
    { title: "كيف أطلب رحلة؟", description: "اختر نقطة الانطلاق والوجهة والخدمة والمركبة، ثم اقترح أجرتك وانتقِ عرضًا.", icon: "help-circle-outline" },
    { title: "كيف أفعّل المزامنة؟", description: "أنشئ مشروع Supabase، أضف المفاتيح العامة إلى إعدادات البناء، وأنشئ الجداول من ملف SQL المرفق.", icon: "cloud-outline" },
    { title: "التواصل مع الدعم", description: "قناة الدعم المباشرة غير موصولة في هذه النسخة التجريبية.", icon: "chatbubble-ellipses-outline" },
  ]} />;
}
