# النشر

الإعداد الموصى به: **Supabase Cloud** لقاعدة البيانات والتخزين والمصادقة، و**Vercel** (أو أي استضافة Node.js 20+) للتطبيق.

## 1. مشروع Supabase
1. أنشئ مشروعًا على supabase.com واختر أقرب منطقة لجمهورك.
2. اربط المشروع وطبّق الهجرات:
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF>
   npx supabase db push                 # يطبق supabase/migrations/*
   ```
3. **البيانات التجريبية اختيارية:** لمعاينة الموقع ممتلئًا نفّذ محتوى `supabase/seed.sql` من SQL Editor، ثم احذفها لاحقًا من لوحة التحكم. للإطلاق المباشر تجاهلها.
4. **Authentication ← Sign In / Providers:** عطّل **Allow new users to sign up**. الحسابات تُنشأ من لوحة التحكم فقط (الملف المحلي `supabase/config.jsonc` معطّل فيه أيضًا).
5. **Authentication ← URL Configuration:** ضع رابط موقعك في Site URL.
6. تأكد أن bucket `media` أُنشئ (تنشئه الهجرات تلقائيًا).

## 2. متغيرات البيئة

| المتغير | المصدر | سري؟ |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings ← API | لا |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key | لا (محمي بـ RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key | **نعم — على الخادم فقط** |
| `NEXT_PUBLIC_SITE_URL` | رابط الموقع النهائي `https://…` | لا |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `ar` أو `en` (احتياطي قبل تحميل الإعدادات) | لا |
| `NEXT_PUBLIC_TIMEZONE` | مثل `Africa/Cairo` | لا |
| `FINGERPRINT_SECRET` | نص عشوائي 32+ حرفًا (`openssl rand -hex 32`) | **نعم** |

لا تضع المفاتيح السرية في أي متغير يبدأ بـ `NEXT_PUBLIC_`، ولا ترفع `.env.local` إلى المستودع.

## 3. Vercel
1. استورد المستودع، الإطار Next.js يُكتشف تلقائيًا.
2. أضف متغيرات البيئة أعلاه لبيئة Production.
3. انشر. الأوامر الافتراضية: `npm run build` ثم `npm start`.
4. اربط النطاق، وحدّث `NEXT_PUBLIC_SITE_URL` وSite URL في Supabase.

على استضافة أخرى: `npm ci && npm run build && npm start` (المنفذ عبر `PORT`).

## 4. بعد النشر
```bash
# من جهازك مع متغيرات بيئة الإنتاج (أو .env.local مؤقتًا بقيم الإنتاج)
npm run admin:create -- --email admin@club.com --password '<strong-password>' --role super_admin --name "مدير النظام"
```
ثم ادخل `/admin` وأكمل الإعدادات (انظر [ADMIN_GUIDE.md](ADMIN_GUIDE.md)).

## قائمة التحقق قبل الإطلاق
- [ ] التسجيل العام معطّل في Supabase Auth.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` و`FINGERPRINT_SECRET` مضبوطان على الخادم فقط.
- [ ] الهوية والألوان والشعار وبيانات الاتصال محدثة.
- [ ] البيانات التجريبية محذوفة (يختفي شريط التنبيه).
- [ ] `NEXT_PUBLIC_SITE_URL` صحيح (يؤثر على sitemap وروابط المشاركة وOpen Graph).
- [ ] أُرسلت `https://موقعك/sitemap.xml` إلى Google Search Console.
- [ ] نسخ احتياطي مفعّل في Supabase (الخطط المدفوعة توفر النسخ اليومي).

## ملاحظات تشغيلية
- **التخزين المؤقت:** الصفحات العامة تُعاد توليدها خلال 60 ثانية، وفورًا عند الحفظ من لوحة التحكم.
- **رؤوس الأمان** (CSP أساسية تمنع الإضافات وتغيير `<base>` وإرسال النماذج لنطاقات خارجية وتضمين الموقع في مواقع أخرى، X-Frame-Options، HSTS، Referrer-Policy، Permissions-Policy، nosniff) معرّفة في `next.config.ts`. الحماية الأساسية من XSS هي تنقية كل HTML مخزن على الخادم. عند إضافة نطاق صور خارجي أضفه إلى `images.remotePatterns` هناك.
- **حدود المعدل** مخزنة في Postgres فتعمل مع أكثر من خادم.
- **البريد:** النشرة والإشعارات البريدية تحتاج مزوّدًا (Resend، SES…)؛ المشتركون محفوظون وقابلون للتصدير CSV.
- **البث المباشر:** أدخل رابط البث الرسمي في المباراة؛ لا يعرض الموقع بثًا غير حقيقي.
