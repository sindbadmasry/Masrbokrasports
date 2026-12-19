# واجهات البرمجة

المنصة لا تعرض REST API عامًا خاصًا بها؛ كل الكتابة تتم عبر **Server Actions** في Next.js (محمية تلقائيًا من CSRF بفحص الأصل `Origin`)، والقراءة من Server Components مباشرة من Supabase. كل الإجراءات تُرجع:

```ts
type Result<T = void> = { ok: true; data?: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
```

## إجراءات الزوار — `src/app/actions/public.ts`

كلها تتحقق بـ Zod، وتحتوي حقل مصيدة `website` يجب أن يبقى فارغًا، وتطبّق حدّ معدل لكل زائر (بصمة مجزأة من IP والمتصفح وسر الخادم):

| الإجراء | المدخلات | الحد |
|---|---|---|
| `subscribeAction` | `email`, `locale` | 5 / ساعة |
| `contactAction` | `name`, `email`, `phone?`, `subject`, `message` | 3 / 10 دقائق |
| `academyApplicationAction` | بيانات اللاعب وولي الأمر والفئة | 3 / ساعة |
| `commentAction` | `news_id`, `author_name`, `body` — يُحفظ بحالة «قيد المراجعة» | 5 / 10 دقائق |
| `voteAction` | `poll_id`, `option_id` — يُرجع النتائج | 20 / 10 دقائق، وصوت واحد لكل استطلاع |
| `trackViewAction` | `path`, `newsId?` | 120 / دقيقة؛ مشاهدة الخبر تُحتسب مرة كل 30 دقيقة للزائر |

أخطاء محتملة: `invalid`, `rate_limited`, `already_voted`, `closed`, `server`.

## إجراءات الإدارة — `src/app/admin/actions/`

كل إجراء يبدأ بـ `requireActionPermission(...)` ثم يتحقق من المدخلات ثم يكتب بجلسة المستخدم (RLS تُطبَّق أيضًا)، ثم يعيد توليد الموقع العام. الاستثناء الوحيد: إنشاء المستخدمين وتغيير كلمات مرورهم يستخدم مفتاح الخدمة على الخادم بعد التحقق من `users.manage`.

| الملف | الإجراءات | الصلاحية |
|---|---|---|
| `auth.ts` | `loginAction` (10 محاولات / 10 دقائق)، `logoutAction` | — |
| `resources.ts` | `saveResourceAction(key, id, values)`، `deleteResourceAction(key, id)`، `quickActionResourceAction(key, id, action)` | حسب المورد في `src/lib/admin/resources.ts` |
| `match.ts` | `updateMatchLiveAction`، `syncScoreFromEventsAction`، `saveLineupAction`، `addEventAction`، `deleteEventAction`، `saveStatsAction` | `matches.manage` |
| `competition.ts` | `addStandingTeamAction`، `updateStandingAction`، `removeStandingTeamAction` | `competitions.manage` |
| `poll.ts` | `savePollOptionAction`، `deletePollOptionAction`، `resetPollVotesAction` | `polls.manage` |
| `settings.ts` | `saveSettingsAction(key, value)`، `purgeDemoDataAction(confirmation)` | `settings.manage` |
| `users.ts` | `createUserAction`، `updateUserAction`، `setUserPasswordAction`، `toggleRolePermissionAction` | `users.manage` |
| `upload.ts` | `uploadMediaAction(FormData)` — 10MB، فحص التوقيع الحقيقي للملف (magic bytes)، 60 رفعًا / 10 دقائق | أي صلاحية محتوى |

## مسارات HTTP

| المسار | الوصف |
|---|---|
| `GET /sitemap.xml` | كل الصفحات العامة باللغتين مع `hreflang` |
| `GET /robots.txt` | يمنع `/admin` و`/api/` وصفحة البحث |
| `GET /feed.xml?lang=ar|en` | RSS لآخر 30 خبرًا |
| `GET /manifest.webmanifest` | بيان تطبيق الويب (الاسم والألوان من الإعدادات) |
| `GET /admin/export/subscribers` | تصدير المشتركين CSV (يتطلب `messages.manage`، محمي من حقن الصيغ) |

## الصفحات العامة

`/{ar|en}` · `/news` · `/news/{slug}` · `/matches` · `/matches/{slug}` · `/team` · `/team/players/{slug}` · `/team/staff/{slug}` · `/competitions` · `/competitions/{slug}` · `/stats` · `/media` · `/academy` · `/history` · `/contact` · `/search?q=` · `/pages/{slug}`

## Supabase RPC

انظر [DATABASE.md](DATABASE.md#الدوال-rpc).
