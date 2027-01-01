# إعداد Supabase لمشوارك

لا تُضمّن مفاتيح Supabase في ملفات المصدر. يقرأ التطبيق الإعدادات العامة من متغيري البناء `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY`، ويعمل محلياً إذا لم يتوفرا أو تعذر الاتصال.

## عبر Supabase Dashboard

1. افتح المشروع ثم **Authentication → Sign In / Providers**، وفعّل **Anonymous Sign-ins**.
2. افتح **SQL Editor** ونفّذ ملفات `migrations/` بترتيب الطابع الزمني: `20261231000000_core_schema.sql` ثم `20270101100000_profile_avatar.sql`. يمكن بدلاً من ذلك تشغيل `schema.sql` أولاً ثم ملف migration الخاص بالصورة والحجز.
3. تأكد من أن قيم URL وPublishable/Anon Key محفوظة في GitHub Actions Secrets بالاسمين `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY`. لا تطبع قيمهما في السجلات أو الشيفرة.

المخطط يستخدم `public.users` (وليس `profiles`) ويربط صف المستخدم بـ `auth.users.id`. تسجيل الدخول المجهول ينشئ هوية auth لازمة لسياسات RLS؛ تتيح migration صورة الملف الشخصية عبر bucket اسمه `avatars`، وتضيف `scheduled_at` للحجز المسبق. إذا فشل الاتصال أو غابت الجداول/السياسات، يبقى التسجيل المحلي متاحاً ولا تنتظر واجهة البداية استجابة Supabase.

## عبر Supabase CLI

من جذر المستودع، إذا لم يوجد `supabase/config.toml`، هيّئ المشروع مرة واحدة ثم اربطه:

```sh
npx supabase init
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

استبدل `<PROJECT_REF>` بمعرّف المشروع الظاهر في عنوانه داخل Supabase. يطبّق `db push` المهاجرات ذات الطوابع الزمنية بالترتيب. يتطلب تشغيل المهاجرات صلاحية إدارة قاعدة البيانات؛ لا تستخدم Publishable/Anon Key كبديل عن اعتماد CLI الإداري.
