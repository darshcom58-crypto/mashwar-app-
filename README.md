# مشوارك | Mashwarak

تطبيق عربي RTL للتفاوض على أجرة الرحلة بالجنيه المصري. أزيلت عروض السائقين الوهمية؛ تتطلب الرحلات الحقيقية إعداد Supabase وإكمال ترحيل `supabase/migrations/20261230150000_initial_mashwar.sql`.

## إعداد Supabase

1. أنشئ مشروع Supabase، وشغّل ملف SQL أعلاه في SQL Editor على مشروع جديد/تجريبي.
2. فعّل Anonymous Sign-ins من إعدادات Authentication. كل تثبيت يحصل على مستخدم مجهول ثابت على الجهاز، وليس مصادقة رقم هاتف.
3. أضف `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY` إلى بيئة البناء (GitHub Actions → Settings → Secrets and variables → Actions)، أو إلى بيئة محلية أثناء البناء. المفتاح المستخدم هو public/anon أو publishable فقط. **ممنوع وضع `service_role` في التطبيق أو الأسرار العامة.**
4. سياسة RLS تمنع قراءة أرقام الهواتف وتسمح للمستخدم قراءة ملفه وحده. اختبر باستخدام مشروع منفصل؛ لا تشغّل migration على قاعدة إنتاج دون مراجعة.

## بناء APK

Node.js 22 وpnpm 9.12.0. تحقق عبر `pnpm install --frozen-lockfile`, `pnpm check` و`pnpm test`. يدويًا: `npx expo prebuild --platform android --no-install` ثم `cd android && ./gradlew assembleDebug`. GitHub Actions يبني عند الدفع إلى `main`، ويرفع `mashwar-android-debug-apk`.

إذا لم تُضبط قيم Supabase، يُبنى التطبيق بواجهة توضح غياب الإعداد، ولا ينبغي اعتباره نسخة متصلة. البناء لا يتطلب مفتاح Google Maps.
