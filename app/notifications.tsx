import React from "react";
import { FeatureInfoPage } from "@/components/mashwarak/FeatureInfoPage";
export default function NotificationsScreen() {
  return <FeatureInfoPage title="الإشعارات" subtitle="تنبيهات رحلاتك" rows={[
    { title: "لا توجد إشعارات جديدة", description: "ستظهر تحديثات عروض السائقين وحالة الرحلة هنا عند تفعيل المزامنة.", icon: "notifications-outline" },
    { title: "تنبيهات الرحلة", description: "أبقِ التطبيق مفتوحًا أثناء التجربة لرؤية تغييرات الحالة.", icon: "navigate-outline" },
  ]} />;
}
