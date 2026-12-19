-- =====================================================================
-- DEMO DATA — fictional sample content for development and preview.
-- Every row is flagged is_demo = true and can be removed in one click from
-- Admin → Settings → "Delete demo data" (public.purge_demo_data()).
-- None of these teams, players or results are real.
-- =====================================================================
select setseed(0.4242);

do $$
declare
  v_season uuid;
  v_prev_season uuid;
  v_league uuid;
  v_cup uuid;
  v_friendly uuid;
  v_own uuid;
  v_teams uuid[];
  v_rot uuid[];
  v_round int;
  v_i int;
  v_home uuid;
  v_away uuid;
  v_kick timestamptz;
  v_match uuid;
  v_hs int;
  v_as int;
  v_status public.match_status;
  v_slug text;
  v_cat_news uuid; v_cat_match uuid; v_cat_academy uuid; v_cat_transfer uuid; v_cat_club uuid;
  v_tag_league uuid; v_tag_youth uuid; v_tag_training uuid;
  v_poll uuid;
  v_u13 uuid; v_u15 uuid; v_u17 uuid;
  v_prog uuid;
  v_coach uuid;
  r record;
begin
  -- Seasons ------------------------------------------------------------
  insert into public.seasons (name, start_date, end_date, is_current, is_demo)
  values ('2025-2026', '2025-08-15', '2026-05-31', false, true) returning id into v_prev_season;
  insert into public.seasons (name, start_date, end_date, is_current, is_demo)
  values ('2026-2027', '2026-08-15', '2027-05-31', true, true) returning id into v_season;

  -- Teams -------------------------------------------------------------
  select id into v_own from public.teams where is_own_club;
  v_teams := array[v_own];
  for r in select * from (values
      ('فريق الشروق', 'Shorouk FC', 'SHR', 'القاهرة'),
      ('فريق الفرسان', 'Fursan FC', 'FRS', 'الإسكندرية'),
      ('فريق الموج الأزرق', 'Blue Wave FC', 'BLW', 'بورسعيد'),
      ('فريق الصاعقة', 'Saeqa FC', 'SAQ', 'المنصورة'),
      ('فريق النخيل', 'Nakheel FC', 'NKH', 'أسوان'),
      ('فريق الرمال الذهبية', 'Golden Sands FC', 'GSD', 'الغردقة'),
      ('فريق القلعة', 'Qalaa FC', 'QLA', 'طنطا')) as t(ar, en, sn, city)
  loop
    insert into public.teams (name_ar, name_en, short_name, city, is_demo)
    values (r.ar, r.en, r.sn, r.city, true) returning id into v_home;
    v_teams := v_teams || v_home;
  end loop;

  -- Competitions ------------------------------------------------------
  insert into public.competitions (slug, season_id, name_ar, name_en, type, rounds_count, description_ar, description_en, is_demo)
  values ('demo-league-2026-2027', v_season, 'الدوري التجريبي', 'Demo League', 'league', 14,
          'بطولة دوري تجريبية لعرض إمكانات المنصة.', 'A sample league used to preview the platform.', true)
  returning id into v_league;
  insert into public.competitions (slug, season_id, name_ar, name_en, type, show_standings, is_demo)
  values ('demo-cup-2026-2027', v_season, 'الكأس التجريبية', 'Demo Cup', 'cup', false, true)
  returning id into v_cup;
  insert into public.competitions (slug, season_id, name_ar, name_en, type, show_standings, is_demo)
  values ('friendlies-2026-2027', v_season, 'مباريات ودية', 'Friendlies', 'friendly', false, true)
  returning id into v_friendly;

  insert into public.standings (competition_id, team_id)
  select v_league, unnest(v_teams);

  -- Players -----------------------------------------------------------
  insert into public.players (slug, team_id, full_name_ar, full_name_en, short_name_ar, short_name_en, shirt_number, position,
                              detailed_position, birth_date, nationality, height_cm, weight_kg, preferred_foot, joined_at,
                              status, is_featured, bio_ar, bio_en, photo_url, sort_order, is_demo)
  select lower(regexp_replace(en, '[^A-Za-z]+', '-', 'g')), v_own, ar, en, sar, sen, num, pos::public.player_position, dpos,
         bd::date, 'مصر', h, w, foot, '2024-07-01'::date + (num * 11), st::public.player_status, feat,
         'لاعب في صفوف الفريق الأول (بيانات تجريبية).', 'First-team player (demo data).',
         '/demo/player.svg', num, true
  from (values
    ('محمود عادل الشناوي', 'Mahmoud Adel El-Shenawy', 'الشناوي', 'El-Shenawy', 1, 'GK', 'حارس مرمى', '1996-03-12', 191, 86, 'right', 'active', true),
    ('يوسف سامي حمدي', 'Youssef Samy Hamdy', 'يوسف سامي', 'Y. Samy', 16, 'GK', 'حارس مرمى', '2001-11-02', 188, 82, 'right', 'active', false),
    ('أحمد طارق فهمي', 'Ahmed Tarek Fahmy', 'طارق', 'Tarek', 2, 'DF', 'ظهير أيمن', '1999-05-20', 178, 72, 'right', 'active', false),
    ('عمر خالد رشدي', 'Omar Khaled Roshdy', 'رشدي', 'Roshdy', 4, 'DF', 'قلب دفاع', '1997-01-08', 188, 83, 'right', 'active', true),
    ('كريم حسن منصور', 'Karim Hassan Mansour', 'منصور', 'Mansour', 5, 'DF', 'قلب دفاع', '1998-09-14', 186, 80, 'left', 'active', false),
    ('مصطفى إبراهيم جاد', 'Mostafa Ibrahim Gad', 'جاد', 'Gad', 3, 'DF', 'ظهير أيسر', '2000-02-27', 175, 70, 'left', 'active', false),
    ('زياد وليد عزت', 'Ziad Walid Ezzat', 'زياد', 'Ziad', 15, 'DF', 'قلب دفاع', '2002-06-30', 184, 78, 'right', 'injured', false),
    ('حازم شريف لطفي', 'Hazem Sherif Lotfy', 'حازم', 'Hazem', 12, 'DF', 'ظهير أيمن', '2003-04-04', 176, 69, 'right', 'active', false),
    ('محمد علي سعد', 'Mohamed Ali Saad', 'سعد', 'Saad', 6, 'MF', 'وسط دفاعي', '1996-12-01', 181, 76, 'right', 'active', false),
    ('إسلام رامي نصر', 'Islam Ramy Nasr', 'نصر', 'Nasr', 8, 'MF', 'وسط', '1999-08-18', 177, 71, 'right', 'active', true),
    ('عبد الرحمن نادر', 'Abdelrahman Nader', 'نادر', 'Nader', 10, 'MF', 'صانع ألعاب', '2000-10-10', 174, 68, 'left', 'active', true),
    ('مروان أشرف بدر', 'Marwan Ashraf Badr', 'بدر', 'Badr', 14, 'MF', 'وسط', '2002-03-22', 179, 73, 'right', 'active', false),
    ('سيف الدين هاني', 'Seif Eldin Hany', 'سيف', 'Seif', 18, 'MF', 'وسط', '2004-01-15', 176, 67, 'both', 'suspended', false),
    ('تامر مجدي فوزي', 'Tamer Magdy Fawzy', 'تامر', 'Tamer', 20, 'MF', 'وسط دفاعي', '1998-07-07', 183, 77, 'right', 'active', false),
    ('عمرو جمال سليم', 'Amr Gamal Selim', 'سليم', 'Selim', 7, 'FW', 'جناح أيمن', '2001-05-05', 172, 66, 'left', 'active', true),
    ('حسام مدحت كمال', 'Hossam Medhat Kamal', 'حسام', 'Hossam', 9, 'FW', 'رأس حربة', '1997-09-29', 185, 80, 'right', 'active', true),
    ('أدهم ياسر عثمان', 'Adham Yasser Osman', 'أدهم', 'Adham', 11, 'FW', 'جناح أيسر', '2003-11-11', 173, 65, 'right', 'active', false),
    ('بلال فتحي رضوان', 'Belal Fathy Radwan', 'بلال', 'Belal', 19, 'FW', 'رأس حربة', '2005-02-02', 182, 74, 'left', 'active', false),
    ('ماجد سمير توفيق', 'Maged Samir Tawfik', 'ماجد', 'Maged', 22, 'DF', 'ظهير أيسر', '2001-08-08', 177, 71, 'left', 'active', false),
    ('شادي عصام نبيل', 'Shady Essam Nabil', 'شادي', 'Shady', 23, 'MF', 'جناح', '2002-12-12', 171, 64, 'right', 'unregistered', false)
  ) as p(ar, en, sar, sen, num, pos, dpos, bd, h, w, foot, st, feat);

  -- Staff --------------------------------------------------------------
  insert into public.staff (slug, full_name_ar, full_name_en, role, title_ar, title_en, nationality, joined_at, bio_ar, bio_en, photo_url, sort_order, is_demo)
  values
    ('hany-ramzy-demo', 'هاني رمزي عبد الله', 'Hany Ramzy Abdallah', 'head_coach', 'المدير الفني', 'Head Coach', 'مصر', '2025-06-01', 'مدير فني (بيانات تجريبية).', 'Head coach (demo data).', '/demo/player.svg', 1, true),
    ('sameh-fouad-demo', 'سامح فؤاد', 'Sameh Fouad', 'assistant_coach', 'المدرب المساعد', 'Assistant Coach', 'مصر', '2025-06-01', null, null, '/demo/player.svg', 2, true),
    ('ayman-taha-demo', 'أيمن طه', 'Ayman Taha', 'goalkeeper_coach', 'مدرب حراس المرمى', 'Goalkeeper Coach', 'مصر', '2025-07-01', null, null, '/demo/player.svg', 3, true),
    ('nabil-azmy-demo', 'نبيل عزمي', 'Nabil Azmy', 'fitness_coach', 'المدرب البدني', 'Fitness Coach', 'مصر', '2025-07-01', null, null, '/demo/player.svg', 4, true),
    ('wael-said-demo', 'وائل سعيد', 'Wael Said', 'team_manager', 'المدير الإداري', 'Team Manager', 'مصر', '2024-01-01', null, null, '/demo/player.svg', 5, true),
    ('dr-mona-hamed-demo', 'د. منى حامد', 'Dr. Mona Hamed', 'medical', 'رئيس الجهاز الطبي', 'Head of Medical', 'مصر', '2024-01-01', null, null, '/demo/player.svg', 6, true),
    ('rana-adel-demo', 'رنا عادل', 'Rana Adel', 'media_officer', 'المسؤول الإعلامي', 'Media Officer', 'مصر', '2024-03-01', null, null, '/demo/player.svg', 7, true);
  select id into v_coach from public.staff where slug = 'hany-ramzy-demo';

  -- League fixtures: double round robin (circle method), every 14 days -----
  v_rot := v_teams;
  for v_round in 1..14 loop
    for v_i in 0..3 loop
      if v_round <= 7 then
        v_home := v_rot[1 + v_i]; v_away := v_rot[8 - v_i];
        if v_i = 0 and v_round % 2 = 0 then v_home := v_rot[8]; v_away := v_rot[1]; end if;
      else
        -- reverse fixtures computed from the first half below
        continue;
      end if;
      v_kick := ('2026-08-21 19:00:00+02'::timestamptz) + ((v_round - 1) * interval '14 days') + (v_i * interval '1 day');
      v_slug := 'demo-league-r' || v_round || '-' || (v_i + 1);
      insert into public.matches (slug, competition_id, round, home_team_id, away_team_id, kickoff_at, venue, referee, status, is_demo)
      values (v_slug, v_league, v_round::text, v_home, v_away, v_kick,
              (select coalesce(stadium, 'ملعب ' || city, 'الملعب الرئيسي') from public.teams where id = v_home), 'حكم تجريبي', 'scheduled', true);
    end loop;
    -- rotate (keep first fixed)
    v_rot := array[v_rot[1], v_rot[8]] || v_rot[2:7];
  end loop;

  insert into public.matches (slug, competition_id, round, home_team_id, away_team_id, kickoff_at, venue, referee, status, is_demo)
  select replace(m.slug, '-r' || m.round || '-', '-r' || (m.round::int + 7) || '-'), m.competition_id, (m.round::int + 7)::text,
         m.away_team_id, m.home_team_id, m.kickoff_at + interval '98 days',
         (select coalesce(stadium, 'ملعب ' || city, 'الملعب الرئيسي') from public.teams where id = m.away_team_id), 'حكم تجريبي', 'scheduled', true
  from public.matches m where m.competition_id = v_league;

  -- Cup + friendly
  insert into public.matches (slug, competition_id, round, home_team_id, away_team_id, kickoff_at, venue, status, is_demo)
  values ('demo-cup-r32', v_cup, 'دور الـ32', v_own, v_teams[5], '2026-10-29 18:00:00+02', 'الملعب الرئيسي', 'scheduled', true),
         ('demo-cup-r16', v_cup, 'دور الـ16', v_teams[3], v_own, '2027-01-14 18:00:00+02', 'ملعب الإسكندرية', 'scheduled', true),
         ('demo-friendly-1', v_friendly, null, v_own, v_teams[8], '2026-08-07 20:00:00+02', 'الملعب الرئيسي', 'scheduled', true);

  -- Results for every match already played -------------------------------
  for r in select * from public.matches where is_demo and kickoff_at < now() order by kickoff_at loop
    v_hs := floor(random() * 3.4)::int;
    v_as := floor(random() * 2.6)::int;
    if r.competition_id = v_cup and v_hs = v_as then v_hs := v_hs + 1; end if;
    update public.matches set status = 'full_time', home_score = v_hs, away_score = v_as, live_minute = null,
      attendance = 5000 + floor(random() * 20000)::int,
      home_formation = case when home_team_id = v_own then '4-3-3' else (array['4-4-2','4-2-3-1','3-5-2'])[1 + floor(random()*3)::int] end,
      away_formation = case when away_team_id = v_own then '4-3-3' else (array['4-4-2','4-2-3-1','5-3-2'])[1 + floor(random()*3)::int] end,
      home_coach = case when home_team_id = v_own then 'هاني رمزي' else 'مدرب تجريبي' end,
      away_coach = case when away_team_id = v_own then 'هاني رمزي' else 'مدرب تجريبي' end
    where id = r.id;
  end loop;

  -- Detailed data (lineups / events / statistics) for the club's played matches -------------
  for r in select * from public.matches where is_demo and status = 'full_time' and v_own in (home_team_id, away_team_id) loop
    declare
      v_starters uuid[];
      v_bench uuid[];
      v_pos text[] := array['GK','RB','CB','CB','LB','CM','CM','CM','RW','ST','LW'];
      v_own_goals int := case when r.home_team_id = v_own then r.home_score else r.away_score end;
      v_opp_goals int := case when r.home_team_id = v_own then r.away_score else r.home_score end;
      v_opp uuid := case when r.home_team_id = v_own then r.away_team_id else r.home_team_id end;
      v_sub_min int[] := array[58 + floor(random()*10)::int, 66 + floor(random()*10)::int, 75 + floor(random()*10)::int];
      v_scorer uuid;
      v_assist uuid;
      g int;
      s int;
    begin
      v_starters := array[
        (select id from public.players where slug = 'mahmoud-adel-el-shenawy'),
        (select id from public.players where slug = 'ahmed-tarek-fahmy'),
        (select id from public.players where slug = 'omar-khaled-roshdy'),
        (select id from public.players where slug = 'karim-hassan-mansour'),
        (select id from public.players where slug = 'mostafa-ibrahim-gad'),
        (select id from public.players where slug = 'mohamed-ali-saad'),
        (select id from public.players where slug = 'islam-ramy-nasr'),
        (select id from public.players where slug = 'abdelrahman-nader'),
        (select id from public.players where slug = 'amr-gamal-selim'),
        (select id from public.players where slug = 'hossam-medhat-kamal'),
        (select id from public.players where slug = 'adham-yasser-osman')];
      v_bench := array[
        (select id from public.players where slug = 'marwan-ashraf-badr'),
        (select id from public.players where slug = 'belal-fathy-radwan'),
        (select id from public.players where slug = 'tamer-magdy-fawzy'),
        (select id from public.players where slug = 'youssef-samy-hamdy'),
        (select id from public.players where slug = 'hazem-sherif-lotfy')];

      -- starters
      for s in 1..11 loop
        insert into public.match_lineups (match_id, team_id, player_id, shirt_number, position_code, slot, is_starter, is_captain, minutes_played, rating)
        values (r.id, v_own, v_starters[s], (select shirt_number from public.players where id = v_starters[s]), v_pos[s], s - 1, true, s = 3,
                case s when 11 then v_sub_min[1] when 10 then v_sub_min[2] when 8 then v_sub_min[3] else 90 end,
                round((6 + random() * 3)::numeric, 1));
      end loop;
      -- substitutes (3 used + 2 unused)
      for s in 1..5 loop
        insert into public.match_lineups (match_id, team_id, player_id, shirt_number, position_code, is_starter, minutes_played, rating)
        values (r.id, v_own, v_bench[s], (select shirt_number from public.players where id = v_bench[s]), null, false,
                case when s <= 3 then 90 - v_sub_min[s] else 0 end,
                case when s <= 3 then round((6 + random() * 2)::numeric, 1) end);
      end loop;
      insert into public.match_events (match_id, type, minute) values (r.id, 'kickoff', 0), (r.id, 'half_time', 45), (r.id, 'second_half', 46), (r.id, 'full_time', 90);
      insert into public.match_events (match_id, team_id, type, minute, player_id, related_player_id)
      values (r.id, v_own, 'substitution', v_sub_min[1], v_bench[1], v_starters[11]),
             (r.id, v_own, 'substitution', v_sub_min[2], v_bench[2], v_starters[10]),
             (r.id, v_own, 'substitution', v_sub_min[3], v_bench[3], v_starters[8]);

      for g in 1..v_own_goals loop
        v_scorer := v_starters[(array[10, 10, 9, 11, 8, 7])[1 + floor(random() * 6)::int]];
        v_assist := v_starters[(array[2, 5, 7, 8, 9, 11])[1 + floor(random() * 6)::int]];
        if v_assist = v_scorer then v_assist := null; end if;
        insert into public.match_events (match_id, team_id, type, minute, player_id, related_player_id)
        values (r.id, v_own, case when random() < 0.12 then 'penalty_goal' else 'goal' end::public.match_event_type,
                5 + floor(random() * 84)::int, v_scorer, v_assist);
      end loop;
      for g in 1..v_opp_goals loop
        insert into public.match_events (match_id, team_id, type, minute, player_name)
        values (r.id, v_opp, 'goal', 5 + floor(random() * 84)::int, 'لاعب رقم ' || (7 + floor(random() * 5)::int));
      end loop;
      if random() < 0.8 then
        insert into public.match_events (match_id, team_id, type, minute, player_id)
        values (r.id, v_own, 'yellow_card', 20 + floor(random() * 65)::int, v_starters[(array[3, 4, 6, 7])[1 + floor(random() * 4)::int]]);
      end if;
      insert into public.match_events (match_id, team_id, type, minute, player_name)
      values (r.id, v_opp, 'yellow_card', 15 + floor(random() * 70)::int, 'لاعب رقم ' || (3 + floor(random() * 5)::int));

      -- statistics
      declare v_pos_own int := 42 + floor(random() * 20)::int;
      begin
        insert into public.match_statistics (match_id, team_id, possession, shots, shots_on_target, corners, fouls, passes, pass_accuracy, yellow_cards, red_cards, offsides)
        values
          (r.id, v_own, v_pos_own, 9 + floor(random()*8)::int, 3 + v_own_goals, 3 + floor(random()*6)::int, 8 + floor(random()*8)::int,
           380 + floor(random()*200)::int, 75 + floor(random()*15)::int,
           (select count(*) from public.match_events where match_id = r.id and team_id = v_own and type = 'yellow_card'), 0, floor(random()*4)::int),
          (r.id, v_opp, 100 - v_pos_own, 6 + floor(random()*8)::int, 2 + v_opp_goals, 2 + floor(random()*5)::int, 9 + floor(random()*8)::int,
           300 + floor(random()*200)::int, 68 + floor(random()*15)::int, 1, 0, floor(random()*4)::int);
      end;

      -- Opponent starting XI by shirt number only (fictional)
      insert into public.match_lineups (match_id, team_id, player_name, shirt_number, slot, is_starter)
      select r.id, v_opp, 'لاعب رقم ' || n, n, n - 1, true from generate_series(1, 11) n;
    end;
  end loop;

  -- News ---------------------------------------------------------------
  insert into public.news_categories (slug, name_ar, name_en, color, sort_order, is_demo) values
    ('club-news', 'أخبار النادي', 'Club News', '#E10600', 1, true),
    ('match-reports', 'تقارير المباريات', 'Match Reports', '#2563EB', 2, true),
    ('academy', 'الأكاديمية', 'Academy', '#16A34A', 3, true),
    ('transfers', 'الانتقالات', 'Transfers', '#F5B700', 4, true),
    ('first-team', 'الفريق الأول', 'First Team', '#9333EA', 5, true);
  select id into v_cat_news from public.news_categories where slug = 'club-news';
  select id into v_cat_match from public.news_categories where slug = 'match-reports';
  select id into v_cat_academy from public.news_categories where slug = 'academy';
  select id into v_cat_transfer from public.news_categories where slug = 'transfers';
  select id into v_cat_club from public.news_categories where slug = 'first-team';

  insert into public.news_tags (slug, name_ar, name_en, is_demo) values
    ('league', 'الدوري', 'League', true), ('youth', 'الناشئين', 'Youth', true), ('training', 'التدريبات', 'Training', true);
  select id into v_tag_league from public.news_tags where slug = 'league';
  select id into v_tag_youth from public.news_tags where slug = 'youth';
  select id into v_tag_training from public.news_tags where slug = 'training';

  insert into public.news (slug, title_ar, title_en, excerpt_ar, excerpt_en, content_ar, content_en, cover_url, category_id,
                           author_name, status, published_at, is_breaking, is_featured, views, is_demo)
  values
    ('demo-team-prepares-for-next-match', 'الفريق الأول يواصل استعداداته لمواجهة الجولة المقبلة',
     'First team steps up preparations for next league fixture',
     'أنهى الفريق الأول مرانه الرئيسي وسط أجواء حماسية استعدادًا للمباراة المقبلة في الدوري.',
     'The first team wrapped up its main session in high spirits ahead of the next league match.',
     '<p>واصل الفريق الأول استعداداته للمواجهة المقبلة في الدوري، حيث ركز الجهاز الفني على الجوانب الخططية والتحولات السريعة.</p><h2>تركيز على الجوانب التكتيكية</h2><p>قسم المدير الفني اللاعبين إلى مجموعات لتطبيق جمل هجومية متنوعة، إلى جانب تدريبات الضغط العالي.</p><blockquote>هذا خبر تجريبي لعرض شكل صفحة المقال.</blockquote>',
     '<p>The first team continued preparing for the next league match, with the coaching staff focusing on tactical shape and fast transitions.</p><h2>Tactical focus</h2><p>Players worked in groups on attacking patterns and high pressing drills.</p><blockquote>This is a demo article showcasing the article layout.</blockquote>',
     '/demo/news-1.svg', v_cat_club, 'المركز الإعلامي', 'published', now() - interval '2 hours', true, true, 1240, true),
    ('demo-academy-trials-open', 'فتح باب الاختبارات لقطاع الناشئين لموسم 2026-2027',
     'Academy trials open for the 2026-2027 season',
     'أعلنت الأكاديمية عن فتح باب التقدم لاختبارات المراحل السنية المختلفة.',
     'The academy has opened applications for trials across all age groups.',
     '<p>يمكن لأولياء الأمور التقديم عبر نموذج طلب الانضمام في صفحة الأكاديمية.</p><ul><li>مواليد 2010 – 2014</li><li>الاختبارات أيام الجمعة</li></ul>',
     '<p>Parents can apply through the application form on the academy page.</p><ul><li>Born 2010 – 2014</li><li>Trials every Friday</li></ul>',
     '/demo/news-2.svg', v_cat_academy, 'المركز الإعلامي', 'published', now() - interval '1 day', false, true, 860, true),
    ('demo-match-report-latest', 'تقرير المباراة: أداء قوي وروح قتالية في الجولة الأخيرة',
     'Match report: a strong, committed display in the latest round',
     'قدم الفريق مباراة قوية في الجولة الماضية من الدوري التجريبي.',
     'The team delivered a strong performance in the latest round of the demo league.',
     '<p>بدأ الفريق المباراة بضغط مرتفع ونجح في السيطرة على منطقة الوسط.</p><p>يمكنكم متابعة جميع الأحداث والإحصائيات في مركز المباراة.</p>',
     '<p>The team started with high pressing and controlled the midfield.</p><p>Follow all events and statistics in the match center.</p>',
     '/demo/news-3.svg', v_cat_match, 'المركز الإعلامي', 'published', now() - interval '3 days', false, true, 2210, true),
    ('demo-new-training-facility', 'النادي يفتتح مركز التأهيل البدني الجديد',
     'Club opens new physical rehabilitation centre',
     'افتتح النادي مركزًا متكاملًا للتأهيل البدني والعلاج الطبيعي.',
     'The club opened a fully equipped rehabilitation and physiotherapy centre.',
     '<p>يضم المركز أحدث أجهزة القياس البدني والعلاج الطبيعي لخدمة الفريق الأول والناشئين.</p>',
     '<p>The centre houses modern fitness testing and physiotherapy equipment for the first team and academy.</p>',
     '/demo/news-4.svg', v_cat_news, 'المركز الإعلامي', 'published', now() - interval '5 days', false, false, 540, true),
    ('demo-contract-extension', 'تجديد عقد قائد الفريق حتى 2029',
     'Captain extends contract until 2029',
     'وقّع قائد الفريق على عقد جديد يمتد لثلاثة مواسم.',
     'The club captain has signed a new three-season contract.',
     '<p>أعرب القائد عن سعادته بالاستمرار وطموحه في تحقيق البطولات.</p>',
     '<p>The captain expressed his happiness to stay and his ambition to win trophies.</p>',
     '/demo/news-5.svg', v_cat_transfer, 'المركز الإعلامي', 'published', now() - interval '8 days', false, false, 1780, true),
    ('demo-u15-win', 'فريق تحت 15 عامًا يحقق فوزًا كبيرًا في بطولة المنطقة',
     'U15 side records a big win in the regional championship',
     'واصل فريق الناشئين نتائجه الإيجابية في بطولة المنطقة.',
     'The U15 team continued its positive run in the regional championship.',
     '<p>نجح الفريق في تحقيق الفوز بفضل الأداء الجماعي المميز.</p>',
     '<p>The team won thanks to an excellent collective display.</p>',
     '/demo/news-6.svg', v_cat_academy, 'المركز الإعلامي', 'published', now() - interval '12 days', false, false, 320, true),
    ('demo-scheduled-article', 'خبر مجدول للنشر لاحقًا (تجريبي)', 'Scheduled article (demo)',
     'هذا الخبر مجدول ولن يظهر للزوار قبل موعد نشره.', 'This article is scheduled and hidden until its publish time.',
     '<p>محتوى مجدول.</p>', '<p>Scheduled content.</p>', '/demo/news-2.svg', v_cat_news, 'المركز الإعلامي', 'published',
     now() + interval '3 days', false, false, 0, true),
    ('demo-draft-article', 'مسودة خبر (تجريبي)', 'Draft article (demo)', null, null, '<p>مسودة.</p>', null, null, v_cat_news,
     'المركز الإعلامي', 'draft', null, false, false, 0, true);

  insert into public.news_tag_map (news_id, tag_id)
  select id, v_tag_league from public.news where slug in ('demo-team-prepares-for-next-match', 'demo-match-report-latest')
  union all select id, v_tag_training from public.news where slug in ('demo-team-prepares-for-next-match', 'demo-new-training-facility')
  union all select id, v_tag_youth from public.news where slug in ('demo-academy-trials-open', 'demo-u15-win');

  insert into public.comments (news_id, author_name, body, status)
  select id, 'مشجع وفي', 'بالتوفيق للفريق في المباراة القادمة!', 'approved'::public.comment_status from public.news where slug = 'demo-team-prepares-for-next-match'
  union all
  select id, 'زائر', 'تعليق بانتظار المراجعة (تجريبي)', 'pending'::public.comment_status from public.news where slug = 'demo-team-prepares-for-next-match';

  -- Media ----------------------------------------------------------------
  insert into public.media (type, category, provider, title_ar, title_en, url, thumbnail_url, season_id, is_featured, taken_at, is_demo)
  select 'image', c::public.media_category, 'upload', t_ar, t_en, u, u, v_season, f, current_date - d, true
  from (values
    ('match_photos', 'لقطات من مباراة الجولة الأخيرة', 'Shots from the latest round', '/demo/news-3.svg', true, 3),
    ('training_photos', 'مران الفريق الأول', 'First team training', '/demo/news-1.svg', true, 1),
    ('training_photos', 'تدريبات الإعداد البدني', 'Physical conditioning drills', '/demo/news-4.svg', false, 6),
    ('player_photos', 'جلسة تصوير اللاعبين', 'Player photoshoot', '/demo/news-5.svg', false, 20),
    ('competition_photos', 'افتتاح الموسم', 'Season opener', '/demo/news-6.svg', false, 110),
    ('match_photos', 'احتفالات الجماهير', 'Fans celebrate', '/demo/news-2.svg', true, 17)
  ) as m(c, t_ar, t_en, u, f, d);

  -- Sponsors ---------------------------------------------------------------
  insert into public.sponsors (name, logo_url, website_url, tier, sort_order, is_demo) values
    ('راعٍ رئيسي تجريبي', '/demo/sponsor-1.svg', null, 'main', 1, true),
    ('شريك رسمي تجريبي', '/demo/sponsor-2.svg', null, 'official', 2, true),
    ('شريك تجريبي', '/demo/sponsor-3.svg', null, 'partner', 3, true),
    ('مورد تجريبي', '/demo/sponsor-4.svg', null, 'supplier', 4, true);

  -- History --------------------------------------------------------------
  insert into public.history_milestones (year, title_ar, title_en, description_ar, description_en, sort_order, is_demo) values
    (2012, 'التأسيس', 'Foundation', 'تأسيس النادي على يد مجموعة من محبي كرة القدم (محتوى تجريبي).', 'The club is founded by a group of football lovers (demo content).', 1, true),
    (2015, 'افتتاح الأكاديمية', 'Academy opens', 'إطلاق أكاديمية الناشئين لاكتشاف المواهب.', 'The youth academy is launched to discover talent.', 2, true),
    (2019, 'الصعود الأول', 'First promotion', 'الصعود إلى الدرجة الأعلى لأول مرة.', 'First-ever promotion to the top division.', 3, true),
    (2024, 'أول لقب', 'First trophy', 'التتويج بأول بطولة رسمية في تاريخ النادي.', 'The first official trophy in club history.', 4, true);
  insert into public.trophies (title_ar, title_en, seasons, image_url, sort_order, is_demo) values
    ('الكأس التجريبية', 'Demo Cup', array['2023-2024'], '/demo/trophy.svg', 1, true),
    ('دوري الدرجة الثانية', 'Second Division', array['2018-2019', '2021-2022'], '/demo/trophy.svg', 2, true);
  insert into public.legends (name_ar, name_en, role_ar, role_en, era, bio_ar, bio_en, photo_url, sort_order, is_demo) values
    ('كابتن سمير الأول', 'Captain Samir', 'قائد تاريخي', 'Historic captain', '2012 – 2020', 'أول قائد في تاريخ النادي (شخصية تجريبية).', 'The club''s first captain (fictional).', '/demo/player.svg', 1, true),
    ('م. فاروق حسني', 'Eng. Farouk Hosny', 'المؤسس', 'Founder', '2012', 'مؤسس النادي (شخصية تجريبية).', 'Club founder (fictional).', '/demo/player.svg', 2, true);

  -- Academy & training ----------------------------------------------------
  insert into public.academy_groups (slug, name_ar, name_en, birth_year_from, birth_year_to, coach_staff_id, schedule_ar, schedule_en, description_ar, description_en, sort_order, is_demo)
  values ('u13-demo', 'تحت 13 سنة', 'Under 13', 2014, 2015, v_coach, 'السبت والاثنين والأربعاء 4:00 م', 'Sat, Mon & Wed 4:00 PM', 'مرحلة التأسيس الفني.', 'Technical foundation phase.', 1, true)
  returning id into v_u13;
  insert into public.academy_groups (slug, name_ar, name_en, birth_year_from, birth_year_to, schedule_ar, schedule_en, description_ar, description_en, sort_order, is_demo)
  values ('u15-demo', 'تحت 15 سنة', 'Under 15', 2012, 2013, 'الأحد والثلاثاء والخميس 5:00 م', 'Sun, Tue & Thu 5:00 PM', 'مرحلة التطوير التكتيكي.', 'Tactical development phase.', 2, true)
  returning id into v_u15;
  insert into public.academy_groups (slug, name_ar, name_en, birth_year_from, birth_year_to, schedule_ar, schedule_en, description_ar, description_en, sort_order, is_demo)
  values ('u17-demo', 'تحت 17 سنة', 'Under 17', 2010, 2011, 'يوميًا عدا الجمعة 6:00 م', 'Daily except Friday 6:00 PM', 'مرحلة الإعداد للفريق الأول.', 'Pathway to the first team.', 3, true)
  returning id into v_u17;

  insert into public.training_programs (title_ar, title_en, phase, description_ar, description_en, starts_on, ends_on, sort_order, is_demo)
  values ('برنامج الإعداد البدني للموسم', 'Pre-season conditioning', 'pre_season', 'رفع معدلات التحمل والقوة قبل انطلاق الموسم.', 'Building endurance and strength before the season.', '2026-07-01', '2026-08-10', 1, true)
  returning id into v_prog;
  insert into public.training_programs (title_ar, title_en, phase, description_ar, description_en, sort_order, is_demo)
  values ('برنامج الحفاظ على اللياقة أثناء الموسم', 'In-season maintenance', 'in_season', 'جلسات استشفاء وتدريبات قوة خفيفة بين المباريات.', 'Recovery and light strength work between matches.', 2, true),
         ('برنامج الناشئين المتكامل', 'Academy development', 'academy', 'تطوير المهارات الأساسية والفهم التكتيكي.', 'Core skills and tactical understanding.', 3, true);

  insert into public.training_sessions (title_ar, title_en, session_type, academy_group_id, starts_at, ends_at, location, is_demo)
  select t_ar, t_en, st, g, date_trunc('day', now()) + (d * interval '1 day') + (h * interval '1 hour'),
         date_trunc('day', now()) + (d * interval '1 day') + ((h + 2) * interval '1 hour'), loc, true
  from (values
    ('مران الفريق الأول — تكتيكي', 'First team — tactical', 'tactical', null::uuid, 1, 17, 'الملعب الرئيسي'),
    ('مران الفريق الأول — استشفاء', 'First team — recovery', 'recovery', null::uuid, 2, 11, 'مركز التأهيل'),
    ('مران الفريق الأول — تحضير المباراة', 'First team — match prep', 'match_prep', null::uuid, 4, 17, 'الملعب الرئيسي'),
    ('تدريب تحت 13', 'U13 training', 'technical', v_u13, 1, 16, 'ملعب الأكاديمية 1'),
    ('تدريب تحت 15', 'U15 training', 'tactical', v_u15, 2, 17, 'ملعب الأكاديمية 2'),
    ('اختبارات بدنية تحت 17', 'U17 fitness testing', 'testing', v_u17, 3, 18, 'مركز التأهيل')
  ) as s(t_ar, t_en, st, g, d, h, loc);

  -- Poll ---------------------------------------------------------------------
  insert into public.polls (type, question_ar, question_en, opens_at, closes_at, is_demo)
  values ('player_of_the_month', 'من هو أفضل لاعب في الشهر؟', 'Who is the player of the month?', now() - interval '2 days', now() + interval '20 days', true)
  returning id into v_poll;
  insert into public.poll_options (poll_id, player_id, sort_order)
  select v_poll, id, row_number() over () from public.players where slug in ('hossam-medhat-kamal', 'abdelrahman-nader', 'omar-khaled-roshdy', 'amr-gamal-selim');

  -- Notifications ---------------------------------------------------------
  insert into public.notifications (type, title_ar, title_en, link, published_at, is_demo)
  values ('general', 'مرحبًا بكم في الموقع الرسمي الجديد (تجريبي)', 'Welcome to the new official website (demo)', '/news', now() - interval '1 day', true);
end;
$$;
