-- Shared hourly store QR sessions. Additive: preserves existing UMKM and badge tables.
create table if not exists public.lokal_business_qr_sessions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.umkm(id) on delete cascade,
  token_hash text not null unique,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create unique index if not exists lokal_one_active_qr_session_per_business
  on public.lokal_business_qr_sessions(business_id) where status = 'active';
create index if not exists lokal_qr_sessions_expiry_idx
  on public.lokal_business_qr_sessions(expires_at);

create table if not exists public.lokal_qr_redemptions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.lokal_business_qr_sessions(id) on delete cascade,
  business_id uuid not null references public.umkm(id) on delete cascade,
  consumer_id uuid not null references auth.users(id) on delete cascade,
  purchase_id uuid references public.lokal_purchases(id) on delete set null,
  redeemed_at timestamptz not null default now(),
  unique(session_id, consumer_id)
);
create index if not exists lokal_qr_redemptions_consumer_idx
  on public.lokal_qr_redemptions(consumer_id, redeemed_at desc);

-- Award visit EXP once per consumer/business lifetime, not once per hourly QR.
create table if not exists public.lokal_business_visits (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references public.umkm(id) on delete cascade,
  first_visit_at timestamptz not null default now(),
  unique(consumer_id, business_id)
);

alter table public.lokal_business_qr_sessions enable row level security;
alter table public.lokal_qr_redemptions enable row level security;
alter table public.lokal_business_visits enable row level security;
-- No direct client writes or reads; Edge Functions use service_role after JWT verification.
revoke all on public.lokal_business_qr_sessions from anon, authenticated;
revoke all on public.lokal_qr_redemptions from anon, authenticated;
revoke all on public.lokal_business_visits from anon, authenticated;

create or replace function public.lokal_redeem_business_session(p_token_hash text, p_consumer_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.lokal_business_qr_sessions%rowtype;
  b public.lokal_badges%rowtype;
  v public.lokal_badge_versions%rowtype;
  purchase_uuid uuid;
  inserted_count integer := 0;
  visit_inserted integer := 0;
  collected boolean := false;
  visit_exp integer := 0;
  badge_exp integer := 0;
  visit_rule text;
  redemption_uuid uuid;
begin
  select * into s from public.lokal_business_qr_sessions where token_hash = p_token_hash for update;
  if not found then raise exception 'QR_INVALID'; end if;
  if s.status <> 'active' or s.expires_at <= now() then
    update public.lokal_business_qr_sessions set status='expired' where id=s.id;
    raise exception 'QR_EXPIRED';
  end if;
  if not exists(select 1 from public.umkm where id=s.business_id and is_published=true and owner_id <> p_consumer_id) then
    raise exception 'BUSINESS_UNAVAILABLE';
  end if;
  insert into public.lokal_qr_redemptions(session_id,business_id,consumer_id)
  values(s.id,s.business_id,p_consumer_id)
  on conflict(session_id,consumer_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then
    return jsonb_build_object('already_checked_in',true,'badge_collected',false,'visit_exp',0,'badge_exp',0);
  end if;
  -- A synthetic verified record preserves the existing collection FK and ledger history.
  insert into public.lokal_purchases(business_id,consumer_id,token_hash,status,expires_at,verified_at)
  values(s.business_id,p_consumer_id,'session:'||s.id::text||':'||p_consumer_id::text,'verified',s.expires_at,now())
  returning id into purchase_uuid;
  update public.lokal_qr_redemptions set purchase_id=purchase_uuid
  where session_id=s.id and consumer_id=p_consumer_id returning id into redemption_uuid;

  insert into public.lokal_business_visits(consumer_id,business_id)
  values(p_consumer_id,s.business_id) on conflict(consumer_id,business_id) do nothing;
  get diagnostics visit_inserted = row_count;
  if visit_inserted > 0 then
    select amount into visit_exp from public.lokal_exp_rules where rule_key='first_verified_purchase' and enabled;
    if visit_exp is null then visit_exp := 0; end if;
    if visit_exp > 0 then
      insert into public.lokal_exp_ledger(consumer_id,amount,transaction_type,reference_id,idempotency_key)
      values(p_consumer_id,visit_exp,'verified_purchase',purchase_uuid,'first-business-visit:'||p_consumer_id::text||':'||s.business_id::text)
      on conflict(idempotency_key) do nothing;
    end if;
  end if;

  select * into b from public.lokal_badges where business_id=s.business_id and is_active=true limit 1;
  if found then
    select * into v from public.lokal_badge_versions where badge_id=b.id order by version desc limit 1;
    if found then
      insert into public.lokal_badge_collections(consumer_id,badge_id,badge_version_id,purchase_id,business_id,design_snapshot)
      values(p_consumer_id,b.id,v.id,purchase_uuid,s.business_id,
        jsonb_build_object('design',v.design,'title',b.title,'rarity',b.rarity,'business_name',(select name from public.umkm where id=s.business_id),'version',v.version))
      on conflict(consumer_id,badge_id) do nothing;
      get diagnostics inserted_count = row_count;
      collected := inserted_count > 0;
      if collected then
        select amount into badge_exp from public.lokal_exp_rules where rule_key='new_badge' and enabled;
        if badge_exp is null then badge_exp := 0; end if;
        if badge_exp > 0 then
          insert into public.lokal_exp_ledger(consumer_id,amount,transaction_type,reference_id,idempotency_key)
          values(p_consumer_id,badge_exp,'new_badge',b.id,'badge:'||p_consumer_id::text||':'||b.id::text)
          on conflict(idempotency_key) do nothing;
        end if;
      end if;
    end if;
  end if;
  insert into public.lokal_audit_log(actor_id,action,entity_type,entity_id,details)
  values(p_consumer_id,'business_check_in','business_qr_session',s.id,
    jsonb_build_object('business_id',s.business_id,'badge_collected',collected,'first_business_visit',visit_inserted>0));
  return jsonb_build_object(
    'already_checked_in',false,'business_id',s.business_id,
    'business_name',(select name from public.umkm where id=s.business_id),
    'badge_collected',collected,'badge_id',b.id,'badge_title',b.title,'rarity',b.rarity,
    'visit_exp',case when visit_inserted>0 then visit_exp else 0 end,
    'badge_exp',case when collected then badge_exp else 0 end,'design',v.design
  );
end; $$;
revoke all on function public.lokal_redeem_business_session(text,uuid) from public, anon, authenticated;
grant execute on function public.lokal_redeem_business_session(text,uuid) to service_role;
