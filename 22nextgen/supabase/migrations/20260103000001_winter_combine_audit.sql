-- Winter Combine Audit & Evaluation schema additions.
-- Adds combine_number, structured awards (MVP/All-Star/Coach Standout),
-- optional Winter Combine invitation/availability tracking (no auto-assigned dates),
-- and updates spreadsheet import application to persist these fields cleanly.

alter table public.athletes
  add column if not exists combine_number text
    check (combine_number is null or length(btrim(combine_number)) <= 40);

create index if not exists athletes_combine_number_idx
  on public.athletes (lower(combine_number))
  where combine_number is not null;

alter table public.athlete_private
  add column if not exists reported_age int
    check (reported_age is null or reported_age between 4 and 25);

alter table public.combine_results
  add column if not exists raw_input text
    check (raw_input is null or length(raw_input) <= 120);

-- Structured event / Turkey Bowl awards (staff read, admin write; never exposed directly to anon).
create table public.athlete_awards (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  award_category text not null check (award_category in (
    'overall_mvp',
    'offensive_mvp',
    'defensive_mvp',
    'youth_division_mvp',
    'older_division_mvp',
    'all_star',
    'coach_standout',
    'other'
  )),
  award_label text not null check (length(btrim(award_label)) between 1 and 160),
  division text check (division is null or length(btrim(division)) <= 80),
  awarded_on date,
  notes text check (notes is null or length(notes) <= 1000),
  source text not null default 'manual' check (source in ('manual', 'import')),
  import_batch_id uuid references public.import_batches (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index athlete_awards_athlete_idx on public.athlete_awards (athlete_id);
create index athlete_awards_category_idx on public.athlete_awards (award_category);
create index athlete_awards_event_idx on public.athlete_awards (event_id) where event_id is not null;
create unique index athlete_awards_dedupe_uidx
  on public.athlete_awards (
    athlete_id,
    coalesce(event_id, '00000000-0000-0000-0000-000000000000'::uuid),
    award_category,
    lower(btrim(award_label))
  );

create trigger athlete_awards_updated before update on public.athlete_awards
  for each row execute function public.set_updated_at();
create trigger athlete_awards_audit after insert or update or delete on public.athlete_awards
  for each row execute function public.audit_row_change();

-- Winter Combine (Dec 30-31, 2026) invitation & availability tracking.
-- Database constraint prevents assigning Dec 30 or Dec 31 before availability is confirmed.
create table public.winter_combine_invitations (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null unique references public.athletes (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  priority_categories text[] not null default '{}',
  schedule_division text check (
    schedule_division is null
    or schedule_division in ('2nd-3rd', '4th-5th', '6th-7th', '8th-9th', 'unassigned')
  ),
  invitation_status text not null default 'pending'
    check (invitation_status in ('pending', 'invited', 'confirmed', 'declined', 'waitlisted')),
  availability_status text not null default 'unconfirmed'
    check (availability_status in ('unconfirmed', 'dec_30', 'dec_31', 'either', 'unavailable')),
  assigned_date date check (
    assigned_date is null or assigned_date in (date '2026-12-30', date '2026-12-31')
  ),
  notes text check (notes is null or length(notes) <= 1000),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint winter_combine_date_matches_availability check (
    assigned_date is null
    or availability_status = 'either'
    or (availability_status = 'dec_30' and assigned_date = date '2026-12-30')
    or (availability_status = 'dec_31' and assigned_date = date '2026-12-31')
  )
);

create index winter_combine_invitations_status_idx on public.winter_combine_invitations (invitation_status, availability_status);
create index winter_combine_invitations_division_idx on public.winter_combine_invitations (schedule_division);

create trigger winter_combine_invitations_updated before update on public.winter_combine_invitations
  for each row execute function public.set_updated_at();
create trigger winter_combine_invitations_audit after insert or update or delete on public.winter_combine_invitations
  for each row execute function public.audit_row_change();

-- Airtight RLS on new tables: no anon access; staff read; admin write.
alter table public.athlete_awards enable row level security;
alter table public.winter_combine_invitations enable row level security;

revoke all on public.athlete_awards, public.winter_combine_invitations from anon, authenticated;
grant select, insert, update, delete on public.athlete_awards, public.winter_combine_invitations to authenticated;
grant all on public.athlete_awards, public.winter_combine_invitations to service_role;

create policy athlete_awards_staff_read on public.athlete_awards for select to authenticated
  using (public.is_staff());
create policy athlete_awards_admin_write on public.athlete_awards for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy winter_combine_invitations_staff_read on public.winter_combine_invitations for select to authenticated
  using (public.is_staff());
create policy winter_combine_invitations_admin_write on public.winter_combine_invitations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Update spreadsheet import application to support combine_number, reported_age,
-- structured awards (MVPs / All-Star / Coach Standout), raw_input, and combined athlete + result sheets.
create or replace function public.apply_import_batch(p_batch uuid, p_mode text, p_allow_overwrite boolean default false)
returns jsonb
language plpgsql set search_path = public, pg_temp
as $$
declare
  v_batch public.import_batches;
  r public.import_rows;
  n jsonb;
  v_created int := 0;
  v_updated int := 0;
  v_skipped int := 0;
  v_failed int := 0;
  v_target uuid;
  v_new uuid;
  v_cur public.athletes;
  v_protect boolean;
  v_priv public.athlete_private;
  v_res jsonb;
  v_award jsonb;
  v_type public.combine_test_types;
  v_count int;
  v_award_count int;
  v_msg text;
  v_status text;
  v_entity uuid;
  v_attempt int;
  v_protocol text;
begin
  if not public.is_admin() then
    raise exception 'Only an admin or owner can apply imports' using errcode = '42501';
  end if;
  if p_mode not in ('add_new', 'update_matched', 'add_and_update', 'preview_only') then
    raise exception 'Invalid import mode %', p_mode;
  end if;
  select * into v_batch from public.import_batches where id = p_batch for update;
  if v_batch.id is null then
    raise exception 'Import batch not found';
  end if;
  if v_batch.status = 'applied' then
    raise exception 'This batch has already been applied';
  end if;
  if p_mode = 'preview_only' then
    update public.import_batches set mode = p_mode, status = 'previewed' where id = p_batch;
    return jsonb_build_object('mode', p_mode, 'created', 0, 'updated', 0, 'skipped', 0, 'failed', 0);
  end if;
  if v_batch.kind = 'combine_results' and v_batch.event_id is null then
    raise exception 'Combine result imports require an event';
  end if;

  for r in select * from public.import_rows where batch_id = p_batch order by row_number loop
    v_status := 'skipped';
    v_msg := null;
    v_entity := null;
    v_count := 0;
    v_award_count := 0;
    begin
      n := r.normalized;
      v_target := coalesce(r.decision_athlete_id, r.matched_athlete_id);

      if r.match_status = 'invalid' or r.decision is null or r.decision = 'skip' then
        v_msg := case when r.match_status = 'invalid' then 'Skipped: row has validation errors'
                      when r.decision is null then 'Skipped: unresolved match needs admin review'
                      else 'Skipped by admin' end;

      elsif v_batch.kind = 'athletes' and r.decision = 'create' then
        if p_mode = 'update_matched' then
          v_msg := 'Skipped: mode is update-matched only';
        else
          insert into public.athletes (
            first_name, last_name, display_name, combine_number, graduation_year, current_grade, primary_position,
            secondary_position, team, school_public, town, state, region, height_in, weight_lb,
            highlight_urls, awards, achievements, bio)
          values (
            n ->> 'first_name', n ->> 'last_name', nullif(n ->> 'display_name', ''),
            nullif(btrim(coalesce(n ->> 'combine_number', '')), ''),
            (n ->> 'graduation_year')::int, (n ->> 'current_grade')::int,
            nullif(n ->> 'primary_position', ''), nullif(n ->> 'secondary_position', ''),
            nullif(n ->> 'team', ''), nullif(n ->> 'school_public', ''), nullif(n ->> 'town', ''),
            nullif(n ->> 'state', ''), nullif(n ->> 'region', ''),
            (n ->> 'height_in')::numeric, (n ->> 'weight_lb')::numeric,
            coalesce(array(select jsonb_array_elements_text(n -> 'highlight_urls')), '{}'),
            coalesce(array(select jsonb_array_elements_text(n -> 'awards')), '{}'),
            coalesce(array(select jsonb_array_elements_text(n -> 'achievements')), '{}'),
            nullif(n ->> 'bio', ''))
          returning id into v_new;
          if n ? 'birth_date' or n ? 'reported_age' or n ? 'school' or n ? 'parent_name' or n ? 'parent_email' or n ? 'parent_phone' then
            insert into public.athlete_private (athlete_id, birth_date, reported_age, school, parent_name, parent_email, parent_phone)
            values (v_new, nullif(n ->> 'birth_date', '')::date, (n ->> 'reported_age')::int, nullif(n ->> 'school', ''),
                    nullif(n ->> 'parent_name', ''), nullif(n ->> 'parent_email', ''), nullif(n ->> 'parent_phone', ''))
            on conflict (athlete_id) do nothing;
          end if;
          v_target := v_new;
          v_status := 'created';
          v_entity := v_new;
        end if;

      elsif v_batch.kind = 'athletes' and r.decision = 'link' then
        if p_mode = 'add_new' then
          v_msg := 'Skipped: matched an existing athlete and mode is add-new only';
        elsif v_target is null then
          raise exception 'No target athlete for link decision';
        else
          select * into v_cur from public.athletes where id = v_target for update;
          if v_cur.id is null then
            raise exception 'Matched athlete no longer exists';
          end if;
          v_protect := v_cur.profile_status = 'approved' and not p_allow_overwrite;
          update public.athletes set
            first_name = public.imp_text(v_cur.first_name, n ->> 'first_name', v_protect),
            last_name = public.imp_text(v_cur.last_name, n ->> 'last_name', v_protect),
            display_name = public.imp_text(v_cur.display_name, n ->> 'display_name', v_protect),
            combine_number = public.imp_text(v_cur.combine_number, n ->> 'combine_number', v_protect),
            graduation_year = public.imp_num(v_cur.graduation_year, (n ->> 'graduation_year')::numeric, v_protect)::int,
            current_grade = public.imp_num(v_cur.current_grade, (n ->> 'current_grade')::numeric, v_protect)::int,
            primary_position = public.imp_text(v_cur.primary_position, n ->> 'primary_position', v_protect),
            secondary_position = public.imp_text(v_cur.secondary_position, n ->> 'secondary_position', v_protect),
            team = public.imp_text(v_cur.team, n ->> 'team', v_protect),
            school_public = public.imp_text(v_cur.school_public, n ->> 'school_public', v_protect),
            town = public.imp_text(v_cur.town, n ->> 'town', v_protect),
            state = public.imp_text(v_cur.state, n ->> 'state', v_protect),
            region = public.imp_text(v_cur.region, n ->> 'region', v_protect),
            height_in = public.imp_num(v_cur.height_in, (n ->> 'height_in')::numeric, v_protect),
            weight_lb = public.imp_num(v_cur.weight_lb, (n ->> 'weight_lb')::numeric, v_protect),
            highlight_urls = public.imp_arr(v_cur.highlight_urls, array(select jsonb_array_elements_text(n -> 'highlight_urls')), v_protect),
            awards = public.imp_arr(v_cur.awards, array(select jsonb_array_elements_text(n -> 'awards')), v_protect),
            achievements = public.imp_arr(v_cur.achievements, array(select jsonb_array_elements_text(n -> 'achievements')), v_protect),
            bio = public.imp_text(v_cur.bio, n ->> 'bio', v_protect)
          where id = v_target;

          select * into v_priv from public.athlete_private where athlete_id = v_target;
          if v_priv.athlete_id is null then
            if n ? 'birth_date' or n ? 'reported_age' or n ? 'school' or n ? 'parent_name' or n ? 'parent_email' or n ? 'parent_phone' then
              insert into public.athlete_private (athlete_id, birth_date, reported_age, school, parent_name, parent_email, parent_phone)
              values (v_target, nullif(n ->> 'birth_date', '')::date, (n ->> 'reported_age')::int, nullif(n ->> 'school', ''),
                      nullif(n ->> 'parent_name', ''), nullif(n ->> 'parent_email', ''), nullif(n ->> 'parent_phone', ''));
            end if;
          else
            update public.athlete_private set
              birth_date = coalesce(nullif(n ->> 'birth_date', '')::date, birth_date),
              reported_age = coalesce((n ->> 'reported_age')::int, reported_age),
              school = coalesce(nullif(n ->> 'school', ''), school),
              parent_name = coalesce(nullif(n ->> 'parent_name', ''), parent_name),
              parent_email = coalesce(nullif(n ->> 'parent_email', ''), parent_email),
              parent_phone = coalesce(nullif(n ->> 'parent_phone', ''), parent_phone)
            where athlete_id = v_target;
          end if;
          v_status := 'updated';
          v_entity := v_target;
        end if;

      elsif v_batch.kind = 'combine_results' then
        if r.decision <> 'link' or v_target is null then
          v_msg := 'Skipped: no matching athlete (import athletes first)';
        else
          -- Optionally backfill combine_number on the matched athlete if provided.
          if nullif(btrim(coalesce(n ->> 'combine_number', '')), '') is not null then
            select * into v_cur from public.athletes where id = v_target for update;
            if v_cur.id is not null and (v_cur.combine_number is null or p_allow_overwrite) then
              update public.athletes set combine_number = btrim(n ->> 'combine_number') where id = v_target;
            end if;
          end if;

          for v_res in select * from jsonb_array_elements(coalesce(n -> 'results', '[]'::jsonb)) loop
            select * into v_type from public.combine_test_types where slug = v_res ->> 'test_slug';
            if v_type.id is null then
              raise exception 'Unknown test type %', v_res ->> 'test_slug';
            end if;
            insert into public.combine_results
              (athlete_id, event_id, test_type_id, value, unit, attempt_number, protocol, tested_on,
               source, import_batch_id, raw_input, created_by)
            values
              (v_target, v_batch.event_id, v_type.id, (v_res ->> 'value')::numeric, v_type.unit,
               coalesce((v_res ->> 'attempt')::int, 1), coalesce(nullif(v_res ->> 'protocol', ''), 'standard'),
               nullif(v_res ->> 'tested_on', '')::date, 'import', p_batch, nullif(v_res ->> 'raw_input', ''), auth.uid());
            v_count := v_count + 1;
          end loop;

          for v_award in select * from jsonb_array_elements(coalesce(n -> 'structured_awards', '[]'::jsonb)) loop
            insert into public.athlete_awards
              (athlete_id, event_id, award_category, award_label, division, source, import_batch_id, created_by)
            values
              (v_target, v_batch.event_id, coalesce(nullif(v_award ->> 'category', ''), 'other'),
               btrim(v_award ->> 'label'), nullif(btrim(coalesce(v_award ->> 'division', '')), ''),
               'import', p_batch, auth.uid())
            on conflict do nothing;
            v_award_count := v_award_count + 1;
          end loop;

          if v_count = 0 and v_award_count = 0 then
            v_msg := 'Skipped: no result or award values in row';
          else
            v_status := 'created';
            v_entity := v_target;
            v_msg := trim(both ' · ' from
              concat_ws(' · ',
                case when v_count > 0 then v_count || ' result(s) added as unverified' end,
                case when v_award_count > 0 then v_award_count || ' award(s) recorded' end
              )
            );
          end if;
        end if;
      end if;

      -- Athlete import follow-up: external ID, event participation, structured awards, and optional inline combine results.
      if v_batch.kind = 'athletes' and v_target is not null and v_status in ('created', 'updated') then
        if nullif(n ->> 'external_id', '') is not null then
          if exists (
            select 1 from public.external_record_mappings
            where entity_type = 'athlete' and source_system = v_batch.source_system
              and external_id = n ->> 'external_id' and entity_id <> v_target
          ) then
            raise exception 'External id % is already linked to a different athlete', n ->> 'external_id';
          end if;
          insert into public.external_record_mappings (entity_id, source_system, external_id, import_batch_id)
          values (v_target, v_batch.source_system, n ->> 'external_id', p_batch)
          on conflict (entity_type, source_system, external_id) do nothing;
        end if;

        if v_batch.event_id is not null then
          insert into public.event_participation (event_id, athlete_id, source)
          values (v_batch.event_id, v_target, 'import')
          on conflict do nothing;

          for v_res in select * from jsonb_array_elements(coalesce(n -> 'results', '[]'::jsonb)) loop
            select * into v_type from public.combine_test_types where slug = v_res ->> 'test_slug';
            if v_type.id is null then
              raise exception 'Unknown test type %', v_res ->> 'test_slug';
            end if;
            v_attempt := coalesce((v_res ->> 'attempt')::int, 1);
            v_protocol := coalesce(nullif(v_res ->> 'protocol', ''), 'standard');
            if not exists (
              select 1 from public.combine_results
              where athlete_id = v_target and event_id = v_batch.event_id and test_type_id = v_type.id
                and attempt_number = v_attempt and protocol = v_protocol and is_current
            ) then
              insert into public.combine_results
                (athlete_id, event_id, test_type_id, value, unit, attempt_number, protocol, tested_on,
                 source, import_batch_id, raw_input, created_by)
              values
                (v_target, v_batch.event_id, v_type.id, (v_res ->> 'value')::numeric, v_type.unit,
                 v_attempt, v_protocol, nullif(v_res ->> 'tested_on', '')::date,
                 'import', p_batch, nullif(v_res ->> 'raw_input', ''), auth.uid());
              v_count := v_count + 1;
            end if;
          end loop;
        end if;

        for v_award in select * from jsonb_array_elements(coalesce(n -> 'structured_awards', '[]'::jsonb)) loop
          insert into public.athlete_awards
            (athlete_id, event_id, award_category, award_label, division, source, import_batch_id, created_by)
          values
            (v_target, v_batch.event_id, coalesce(nullif(v_award ->> 'category', ''), 'other'),
             btrim(v_award ->> 'label'), nullif(btrim(coalesce(v_award ->> 'division', '')), ''),
             'import', p_batch, auth.uid())
          on conflict do nothing;
          v_award_count := v_award_count + 1;
        end loop;

        if v_count > 0 or v_award_count > 0 then
          v_msg := trim(both ' · ' from
            concat_ws(' · ',
              v_msg,
              case when v_count > 0 then v_count || ' result(s) added as unverified' end,
              case when v_award_count > 0 then v_award_count || ' award(s) recorded' end
            )
          );
        end if;
      end if;

      update public.import_rows set result_status = v_status, result_message = v_msg, result_entity_id = v_entity
      where id = r.id;
      if v_status = 'created' then v_created := v_created + 1;
      elsif v_status = 'updated' then v_updated := v_updated + 1;
      else v_skipped := v_skipped + 1; end if;
    exception when others then
      v_failed := v_failed + 1;
      update public.import_rows set result_status = 'failed', result_message = left(sqlerrm, 500) where id = r.id;
    end;
  end loop;

  update public.import_batches set
    status = 'applied', mode = p_mode, allow_overwrite = p_allow_overwrite, applied_by = auth.uid(), applied_at = now(),
    summary = jsonb_build_object('created', v_created, 'updated', v_updated, 'skipped', v_skipped, 'failed', v_failed)
  where id = p_batch;
  perform public.write_audit('import_applied', 'import_batches', p_batch::text, null, null,
    jsonb_build_object('mode', p_mode, 'created', v_created, 'updated', v_updated, 'skipped', v_skipped, 'failed', v_failed));
  return jsonb_build_object('mode', p_mode, 'created', v_created, 'updated', v_updated, 'skipped', v_skipped, 'failed', v_failed);
end;
$$;

create or replace function public.purge_import_raw(p_batch uuid) returns void
language plpgsql set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.import_rows
  set raw = '{}'::jsonb,
      normalized = normalized - 'birth_date' - 'reported_age' - 'parent_name' - 'parent_email' - 'parent_phone' - 'school'
  where batch_id = p_batch;
  update public.import_batches set raw_purged_at = now() where id = p_batch;
  perform public.write_audit('import_raw_purged', 'import_batches', p_batch::text);
end;
$$;
