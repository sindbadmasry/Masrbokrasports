# قاعدة البيانات

Postgres على Supabase. المخطط بالكامل في `supabase/migrations/` (تُطبَّق بالترتيب):

| الملف | المحتوى |
|---|---|
| `…0001_core_schema.sql` | الجداول، القيود، الفهارس، البحث النصي، الأدوار والصلاحيات الأساسية |
| `…0002_security_and_functions.sql` | الأدوار والصلاحيات الافتراضية، محفزات التدقيق والإشعارات، دوال RPC، RLS، التخزين |
| `…0003_default_settings.sql` | إعدادات الموقع الافتراضية |
| `…0004_admin_functions.sql` | دوال الإدارة: استبدال التشكيلة، النتيجة من الأحداث، كيانات سجل التدقيق |
| `…0005_protect_super_admin_role.sql` | منع تعديل صلاحيات دور مدير النظام عبر API |

الأنواع المولدة: `src/types/database.ts` (`npm run db:types`).

## الجداول

**الصلاحيات والمستخدمون**
- `roles`, `permissions`, `role_permissions` — نظام RBAC؛ صلاحيات كل دور قابلة للتعديل من لوحة التحكم (عدا مدير النظام).
- `profiles` — حساب الإدارة: الدور، التفعيل، آخر دخول. يُنشأ تلقائيًا لكل مستخدم Auth.

**الإعدادات:** `site_settings (key, value jsonb)` — المفاتيح: `identity`, `theme`, `localization`, `navigation`, `homepage`, `social`, `contact`, `seo`. تُتحقق بمخططات `src/lib/settings/schema.ts`.

**الفريق والبطولات**
- `teams` — نادينا (`is_own_club`) والمنافسون.
- `seasons` — موسم حالي واحد فقط (فهرس فريد جزئي).
- `competitions` — دوري/كأس/ودي، نظام النقاط، معايير فك التعادل `tiebreakers text[]`.
- `standings` — الفرق المشاركة في البطولة، المجموعة، تعديل النقاط. الترتيب نفسه يُحسب من النتائج.
- `players`, `staff`, `player_tests`.

**المباريات:** `matches` (الحالة، النتيجة، ركلات الترجيح، الملعب، روابط البث والملخص) · `match_lineups` (أساسي/احتياطي، المركز، الإحداثيات) · `match_events` (هدف، هدف عكسي، ركلة جزاء، بطاقات، تبديل...) · `match_statistics` (لكل فريق: استحواذ، تسديدات، ...).

**المحتوى:** `news`, `news_categories`, `news_tags`, `news_tag_map`, `comments`, `media`, `pages`, `history_milestones`, `trophies`, `legends`, `sponsors`, `notifications`.

**الأكاديمية:** `academy_groups`, `training_programs`, `training_sessions`, `academy_applications`.

**التفاعل:** `polls`, `poll_options`, `poll_votes` (فريد لكل استطلاع + بصمة) · `subscribers` · `contact_messages`.

**النظام:** `audit_logs` · `page_views` (يومي لكل مسار) · `rate_limits`.

### اصطلاحات
- مفاتيح UUID، `created_at`/`updated_at` تلقائية.
- الحذف **ناعم** (`deleted_at`) للمحتوى الرئيسي، فلا يضيع شيء بالخطأ ويُسجَّل في التدقيق.
- `is_demo` على البيانات التجريبية؛ `purge_demo_data()` تحذفها فقط.
- `slug` بأحرف إنجليزية صغيرة وشرطات (قيد CHECK).
- الهدف العكسي: `team_id` هو فريق اللاعب الذي سجله، ويُحتسب للخصم.

## الصلاحيات الافتراضية

| الصلاحية | مدير النظام | مدير النادي | محرر الأخبار | مدير المباريات | مدير الفريق | مدير الوسائط |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| dashboard.view | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| news.manage, comments.moderate, pages.manage | ✓ | ✓ | ✓ | | | |
| notifications.manage, polls.manage | ✓ | ✓ | ✓ | ✓ | | |
| matches.manage, competitions.manage | ✓ | ✓ | | ✓ | | |
| players.manage, staff.manage, academy.manage | ✓ | ✓ | | | ✓ | |
| media.manage, sponsors.manage, history.manage | ✓ | ✓ | | | | ✓ |
| messages.manage, settings.manage, audit.view | ✓ | ✓ | | | | |
| users.manage | ✓ | | | | | |

## Row Level Security

RLS مفعّلة على **كل** الجداول العامة.

- **قراءة عامة** (anon) للمحتوى المنشور فقط: الأخبار `status='published' and published_at <= now()` (المجدولة لا تظهر قبل موعدها)، التعليقات المعتمدة، الصفحات المنشورة، الرعاة النشطون، الاستطلاعات المفتوحة، الحصص التدريبية العامة، وكل ما لم يُحذف.
- **الإدارة** لكل جدول مشروطة بـ `has_permission('<perm>')`، وهي تتحقق أن الحساب **مفعّل**؛ تعطيل الحساب يسحب كل صلاحياته فورًا.
- **جداول خاصة بلا قراءة عامة:** `contact_messages`, `subscribers`, `academy_applications`, `player_tests`, `poll_votes`, `audit_logs`, `page_views`, `profiles`, `rate_limits` (الأخير بلا سياسات: مفتاح الخدمة فقط).
- **الحسابات:** لا يستطيع أحد تغيير دوره أو تعطيل نفسه، ويجب بقاء مدير نظام مفعّل واحد على الأقل (محفز `guard_profile_changes`). صلاحيات دور مدير النظام لا تُعدَّل عبر API.
- **التخزين:** bucket `media` عام القراءة، الرفع لأصحاب صلاحيات المحتوى فقط، الحذف لـ `media.manage`، الحد 10MB وأنواع صور/فيديو محددة.

## الدوال (RPC)

| الدالة | من يستدعيها | الوظيفة |
|---|---|---|
| `has_permission`, `has_any_permission`, `my_permissions` | المستخدم المسجل | التحقق من الصلاحيات |
| `cast_vote(poll, option, voter_hash)` | الخادم فقط | تصويت مرة واحدة: `ok` / `already_voted` / `closed` / `invalid_option` |
| `poll_results(poll)` | الجميع | عدد الأصوات لكل خيار |
| `check_rate_limit(key, max, seconds)` | الخادم فقط | حد معدل بنافذة ثابتة مشتركة بين كل الخوادم |
| `increment_news_views`, `track_page_view` | الخادم فقط | الإحصاءات |
| `set_news_tags`, `set_current_season` | المحرر المخوّل | عمليات ذرية |
| `replace_match_lineup(match, team, rows)` | `matches.manage` | استبدال التشكيلة ذريًا |
| `match_score_from_events(match)` | المستخدم المسجل | حساب النتيجة من أحداث الأهداف |
| `purge_demo_data()` | `settings.manage` | حذف البيانات التجريبية فقط |
| `audit_entities()` | `audit.view` | قائمة الكيانات لفلتر سجل التدقيق |

## المحفزات
- `audit_row_change` على جداول المحتوى والإعدادات والمستخدمين: يسجل الفاعل والعملية والحقول المتغيرة (لا يسجل الهجرات والبذور).
- `notify_match_status`: إشعار تلقائي عند تغير حالة المباراة إلى مباشرة أو انتهت أو مؤجلة أو ملغاة.
- `notify_breaking_news`: إشعار عند نشر خبر عاجل.
- `set_updated_at`, `handle_new_user`, `guard_profile_changes`, `guard_super_admin_permissions`.
