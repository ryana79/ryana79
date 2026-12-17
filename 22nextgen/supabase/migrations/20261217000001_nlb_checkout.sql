update public.events set venue_name='Daniel P. Ryan Field', city='Monroe Township',
  region='Central Jersey', capacity=750, price_cents=6500,
  price_note='First 50 per division $65, then $79', eligibility_notes='Five divisions of 150 athletes',
  seo_description='NJ Loves Ball hosted by Monroe Wolverines on February 15, 2027 at Daniel P. Ryan Field, Monroe Township, NJ.'
where slug='nj-loves-ball';

-- Only active holds and completed purchases occupy inventory. Expired holds
-- are deleted to minimize retention of family contact details.
create table public.nlb_registrations (
  id uuid primary key default gen_random_uuid(),
  live boolean not null,
  division int not null check (division between 1 and 5),
  division_name text not null,
  slot int not null check (slot between 1 and 150),
  cents int generated always as (case when slot<=50 then 6500 else 7900 end) stored,
  athlete text not null, grade int not null check (grade between 2 and 12),
  position text not null, shirt text not null,
  guardian text not null, email text not null, phone text not null,
  waiver_text text not null, waiver_accepted boolean not null check (waiver_accepted),
  media boolean not null default false,
  created_at timestamptz not null default now(),
  source_hash text, session_id text unique, paid_at timestamptz,
  check (paid_at is null or session_id is not null),
  unique(live, division, slot)
);
create unique index nlb_one_entry on public.nlb_registrations(live,lower(email),lower(athlete));
alter table public.nlb_registrations enable row level security;
revoke all on public.nlb_registrations from public, anon, authenticated;
grant select on public.nlb_registrations to authenticated;
grant select,insert,update,delete on public.nlb_registrations to service_role;
create policy nlb_paid_admin on public.nlb_registrations for select to authenticated
  using (paid_at is not null and public.is_admin());

create function public.nlb_inventory(p_live boolean)
returns table(division int, remaining int, early int)
language sql stable security invoker set search_path = '' as $$
  select d,150-count(r.slot)::int,50-(count(r.slot) filter(where r.slot<=50))::int
  from generate_series(1,5) d left join public.nlb_registrations r
    on r.division=d and r.live=p_live and (r.session_id is not null or r.created_at>now()-interval '5 minutes')
  group by d order by d;
$$;

create function public.nlb_reserve(p_live boolean, p_division int, p_quote int, p_form jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare n int; result uuid;
begin
  perform pg_advisory_xact_lock(2270215,p_division);
  -- Never hand out a Checkout URL before atomically binding session_id.
  delete from public.nlb_registrations where session_id is null and created_at<=now()-interval '5 minutes';
  if p_form->>'source' is not null then
    perform pg_advisory_xact_lock(2270216,hashtext(p_form->>'source'));
    if (select count(*) from public.nlb_registrations where live=p_live
        and source_hash=p_form->>'source' and paid_at is null)>=5 then return null; end if;
  end if;
  select min(s) into n from generate_series(1,150) s where not exists
    (select 1 from public.nlb_registrations where live=p_live and division=p_division and slot=s);
  if n is null or p_quote is distinct from (case when n<=50 then 6500 else 7900 end) then return null; end if;
  insert into public.nlb_registrations(live,division,division_name,slot,athlete,grade,position,shirt,
    source_hash,guardian,email,phone,waiver_text,waiver_accepted,media)
  values(p_live,p_division,p_form->>'divisionName',n,p_form->>'athlete',(p_form->>'grade')::int,
    p_form->>'position',p_form->>'shirt',p_form->>'source',p_form->>'guardian',p_form->>'email',p_form->>'phone',
    p_form->>'waiverText',(p_form->>'waiver')::boolean,(p_form->>'media')::boolean)
  returning id into result;
  return result;
end $$;
revoke all on function public.nlb_inventory(boolean), public.nlb_reserve(boolean,int,int,jsonb) from public,anon,authenticated;
grant execute on function public.nlb_inventory(boolean), public.nlb_reserve(boolean,int,int,jsonb) to service_role;
