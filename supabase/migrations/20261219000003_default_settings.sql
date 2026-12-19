-- Default site configuration (editable from Admin → Settings). Not demo data.

insert into public.site_settings (key, value) values
('identity', jsonb_build_object(
  'name_ar', 'نادي مصر بكرة الرياضي',
  'name_en', 'Masr Bokra Sports Club',
  'short_name', 'MBS',
  'slogan_ar', 'شغف اليوم.. أبطال الغد',
  'slogan_en', 'Today''s passion, tomorrow''s champions',
  'logo_url', '/brand/crest.svg',
  'founded_year', null
)),
('theme', jsonb_build_object('primary', '#E10600', 'accent', '#F5B700', 'font', 'cairo')),
('localization', jsonb_build_object('default_locale', 'ar')),
('social', jsonb_build_object('facebook', '', 'x', '', 'instagram', '', 'youtube', '', 'tiktok', '')),
('contact', jsonb_build_object('email', '', 'phone', '', 'address_ar', '', 'address_en', '', 'map_url', '')),
('seo', jsonb_build_object(
  'title_ar', 'نادي مصر بكرة الرياضي — الموقع الرسمي',
  'title_en', 'Masr Bokra Sports Club — Official Website',
  'description_ar', 'الموقع الرسمي: الأخبار، المباريات، اللاعبون، الإحصائيات والمركز الإعلامي.',
  'description_en', 'Official website: news, matches, players, statistics and media center.',
  'keywords', 'كرة القدم, football, club',
  'og_image_url', '',
  'twitter_handle', ''
)),
('homepage', jsonb_build_object(
  'hero_count', 5,
  'featured_competition_id', null,
  'sections', jsonb_build_array(
    jsonb_build_object('key', 'hero', 'visible', true),
    jsonb_build_object('key', 'latest_news', 'visible', true),
    jsonb_build_object('key', 'match_center', 'visible', true),
    jsonb_build_object('key', 'team_stats', 'visible', true),
    jsonb_build_object('key', 'featured_players', 'visible', true),
    jsonb_build_object('key', 'media', 'visible', true),
    jsonb_build_object('key', 'standings', 'visible', true),
    jsonb_build_object('key', 'poll', 'visible', true),
    jsonb_build_object('key', 'sponsors', 'visible', true)
  )
)),
('navigation', jsonb_build_object(
  'items', jsonb_build_array(
    jsonb_build_object('key', 'home', 'visible', true),
    jsonb_build_object('key', 'news', 'visible', true),
    jsonb_build_object('key', 'matches', 'visible', true),
    jsonb_build_object('key', 'team', 'visible', true),
    jsonb_build_object('key', 'competitions', 'visible', true),
    jsonb_build_object('key', 'stats', 'visible', true),
    jsonb_build_object('key', 'media', 'visible', true),
    jsonb_build_object('key', 'academy', 'visible', true),
    jsonb_build_object('key', 'history', 'visible', true),
    jsonb_build_object('key', 'contact', 'visible', true)
  )
))
on conflict (key) do nothing;

-- The club itself (kept in sync with the "identity" settings by the admin app).
insert into public.teams (name_ar, name_en, short_name, logo_url, is_own_club)
values ('نادي مصر بكرة الرياضي', 'Masr Bokra Sports Club', 'MBS', '/brand/crest.svg', true);

insert into public.pages (slug, title_ar, title_en, content_ar, content_en, sort_order) values
('privacy-policy', 'سياسة الخصوصية', 'Privacy Policy',
 '<p>نحترم خصوصيتك. نجمع فقط البيانات التي ترسلها طوعًا عبر النماذج (التواصل، طلبات الانضمام، الاشتراك، التعليقات) ونستخدمها للرد عليك وتحسين خدماتنا. لا نبيع بياناتك لأي طرف ثالث. لحذف بياناتك تواصل معنا عبر صفحة التواصل.</p><p>لحماية التصويت من التكرار نحتفظ ببصمة مشفرة غير قابلة للعكس لعنوان الاتصال، ولا نخزن عنوان IP نفسه.</p>',
 '<p>We respect your privacy. We only collect the data you voluntarily submit through our forms (contact, academy applications, subscriptions, comments) and use it to respond to you and improve our services. We never sell your data. To have your data deleted, reach us through the contact page.</p><p>To prevent duplicate voting we keep a one-way hashed fingerprint of the connection; the IP address itself is not stored.</p>',
 1),
('terms', 'شروط الاستخدام', 'Terms of Use',
 '<p>جميع المحتويات المنشورة على هذا الموقع مملوكة للنادي ما لم يُذكر خلاف ذلك. يُسمح بمشاركة الروابط، ويُمنع إعادة نشر المحتوى دون إذن مكتوب. التعليقات تخضع للمراجعة قبل النشر.</p>',
 '<p>All content on this website is owned by the club unless stated otherwise. Sharing links is welcome; republishing content requires written permission. Comments are moderated before publication.</p>',
 2);
