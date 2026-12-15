-- NJ Loves Ball public showcase (Feb 15, 2027). Venue and prices stay null until confirmed.
insert into public.events (
  slug, title, event_type, summary, event_date, start_time, end_time, time_zone,
  state, eligible_grades, eligibility_notes, capacity, registration_status, featured, status,
  seo_title, seo_description, published_at
) values (
  'nj-loves-ball',
  'NJ Loves Ball',
  'showcase',
  'A one-day football showcase with verified athletic testing, position coaching, live competition, and official 22 NEXT GEN rankings. Open to grades 2–12.',
  '2027-02-15',
  '08:00',
  '19:00',
  'America/New_York',
  'NJ',
  array[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  'Youth 2–5 · Middle school 6–8 · High school 9–12',
  400,
  'coming_soon',
  true,
  'published',
  'NJ Loves Ball | February 15, 2027 Football Showcase',
  'NJ Loves Ball — for the love of the game. Monday, February 15, 2027. 400 athletes, three divisions, one stage. Grades 2–12 football showcase with testing, competition, and rankings.',
  '2026-12-15T00:00:00.000Z'
)
on conflict (slug) do update set
  title = excluded.title,
  event_type = excluded.event_type,
  summary = excluded.summary,
  event_date = excluded.event_date,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  time_zone = excluded.time_zone,
  state = excluded.state,
  eligible_grades = excluded.eligible_grades,
  eligibility_notes = excluded.eligibility_notes,
  capacity = excluded.capacity,
  registration_status = 'coming_soon',
  featured = true,
  status = 'published',
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  -- Keep venue and prices unpublished until they are confirmed in admin.
  venue_name = null,
  address_line = null,
  city = null,
  postal_code = null,
  price_cents = null,
  price_note = null,
  jotform_form_id = null,
  jotform_url = null;

-- Allow interest capture for NJ Loves Ball through submit_event_lead (alongside 2027 calendar dates).
create or replace function public.submit_event_lead(
  p_name text,
  p_email text,
  p_grade_band text,
  p_town text,
  p_event_slugs text[],
  p_news_opt_in boolean
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_name text := btrim(coalesce(p_name, ''));
  v_grade text := nullif(btrim(coalesce(p_grade_band, '')), '');
  v_town text := nullif(btrim(coalesce(p_town, '')), '');
  v_slug text;
  v_id uuid;
  v_news boolean;
  v_inserted uuid;
begin
  if v_name = '' or length(v_name) > 160 then
    raise exception 'Enter the parent or guardian name.' using errcode = '23514';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Enter a valid email address.' using errcode = '23514';
  end if;
  if v_town is not null and length(v_town) > 120 then
    raise exception 'Town is too long.' using errcode = '23514';
  end if;
  if v_grade is not null and v_grade not in ('3rd-6th grade', '7th-9th grade', 'Other') then
    raise exception 'Choose a grade band or leave it blank.' using errcode = '23514';
  end if;
  if p_event_slugs is null or cardinality(p_event_slugs) < 1 or cardinality(p_event_slugs) > 8 then
    raise exception 'Choose at least one event.' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(p_event_slugs) as slug
    where slug not in (
      'shore-easter-classic',
      'her-flag-performance',
      'usa-freedom-football-day',
      'turkey-bowl-2027',
      'nj-loves-ball'
    )
  ) then
    raise exception 'Choose an event from the 2027 calendar.' using errcode = '23514';
  end if;

  insert into public.event_leads (email, parent_name, grade_band, town, source, last_submitted_at)
  values (v_email, v_name, v_grade, v_town, 'website', now())
  on conflict (email) do update set
    parent_name = excluded.parent_name,
    grade_band = coalesce(excluded.grade_band, public.event_leads.grade_band),
    town = coalesce(excluded.town, public.event_leads.town),
    last_submitted_at = now()
  returning id into v_id;

  select news_opt_in into v_news from public.event_leads where id = v_id;
  if coalesce(p_news_opt_in, false) and not v_news then
    update public.event_leads set news_opt_in = true, news_opt_in_at = now() where id = v_id;
    insert into public.event_lead_opt_ins (lead_id, kind, value, source)
    values (v_id, 'general_news', 'opted_in', 'website');
  end if;

  for v_slug in select distinct slug from unnest(p_event_slugs) as slug loop
    insert into public.event_lead_interests (lead_id, event_slug, source)
    values (v_id, v_slug, 'website')
    on conflict (lead_id, event_slug) do nothing
    returning lead_id into v_inserted;
    if v_inserted is not null then
      insert into public.event_lead_opt_ins (lead_id, kind, event_slug, value, source)
      values (v_id, 'event_updates', v_slug, 'opted_in', 'website');
    end if;
    v_inserted := null;
  end loop;
end;
$$;
