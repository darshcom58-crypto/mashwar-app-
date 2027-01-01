# إعداد Supabase لمشوارك

لا تُضمّن مفاتيح Supabase في ملفات المصدر. يقرأ التطبيق `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY` من إعدادات البناء، ويعمل محلياً إذا غابت أو تعذر الاتصال.

## عبر Supabase Dashboard

1. افتح المشروع ثم **Authentication → Sign In / Providers**، وفعّل **Anonymous Sign-ins**.
2. افتح **SQL Editor** والصق محتوى [`setup.sql`](./setup.sql) كاملاً وشغّله. يجمع المخطط الأساسي والصورة والحجز في نص واحد، وهو آمن لإعادة التشغيل.
3. إذا كان نموذج قديم قد أنشأ `public.rides` مع نوع `ride_status`، يحفظه الإعداد باسم `public.legacy_rides_20261230` بدلاً من حذف البيانات، ثم ينشئ مخطط التطبيق الحالي. لا ينشئ الإعداد أنواع enum مخصصة؛ لذلك لا يكرر الخطأ `42710: type "ride_status" already exists`.
4. احتفظ بعنوان المشروع والمفتاح العام في GitHub Actions Secrets بالاسمين `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY`. لا تضع القيم في ملفات المصدر أو سجلات البناء.

المخطط الحالي يستخدم `public.users` ويربط المستخدم بـ`auth.users.id`. الدخول المجهول ينشئ هوية Auth اللازمة لسياسات RLS. يضيف الإعداد bucket باسم `avatars` وسياسات الوصول للصورة وعمود `scheduled_at` للحجز المسبق. إذا فشل الاتصال أو كانت المزامنة غير متاحة، يبقى التسجيل المحلي متاحاً.

## عبر Supabase CLI

من جذر المستودع، إذا لم يوجد `supabase/config.toml`، هيّئ المشروع مرة واحدة ثم اربطه:

```sh
npx supabase init
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

استبدل `<PROJECT_REF>` بمعرّف المشروع الظاهر في عنوانه داخل Supabase. أصبحت migration النموذج القديم no-op للمشاريع الجديدة، وتطبق `20270101120000_idempotent_setup.sql` المخطط الحالي حتى إذا كانت الإصدارات السابقة مسجلة بالفعل. يتطلب تشغيل المهاجرات صلاحية إدارة قاعدة البيانات؛ لا تستخدم Publishable/Anon Key بديلاً عن اعتماد CLI الإداري.
