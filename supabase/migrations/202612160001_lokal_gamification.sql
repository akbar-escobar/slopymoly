-- LOKAL gamification foundation. Additive migration; preserves the existing umkm table.
-- Assumption: public.umkm.id is UUID and public.umkm.owner_id references auth.users(id).
create table if not exists public.lokal_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Local Explorer',
  avatar_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lokal_badges (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.umkm(id) on delete cascade,
  title text not null,
  description text not null default '',
  rarity text not null default 'common' check (rarity in ('common','uncommon','rare','epic','legendary','limited')),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists lokal_one_active_badge_per_business
  on public.lokal_badges(business_id) where is_active;

create table if not exists public.lokal_badge_versions (
  id uuid primary key default gen_random_uuid(),
  badge_id uuid not null references public.lokal_badges(id) on delete restrict,
  version integer not null check (version > 0),
  design jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (badge_id, version)
);

create table if not exists public.lokal_purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.umkm(id) on delete restrict,
  consumer_id uuid references auth.users(id) on delete set null,
  token_hash text unique not null,
  status text not null default 'issued' check (status in ('issued','verified','expired','cancelled')),
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists lokal_purchases_consumer_idx on public.lokal_purchases(consumer_id, created_at desc);
create index if not exists lokal_purchases_business_idx on public.lokal_purchases(business_id, created_at desc);

create table if not exists public.lokal_badge_collections (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid not null references auth.users(id) on delete cascade,
  badge_id uuid not null references public.lokal_badges(id) on delete restrict,
  badge_version_id uuid not null references public.lokal_badge_versions(id) on delete restrict,
  purchase_id uuid not null unique references public.lokal_purchases(id) on delete restrict,
  business_id uuid not null references public.umkm(id) on delete restrict,
  design_snapshot jsonb not null,
  collected_at timestamptz not null default now(),
  unique (consumer_id, badge_id)
);
create index if not exists lokal_collections_consumer_idx on public.lokal_badge_collections(consumer_id, collected_at desc);

create table if not exists public.lokal_exp_ledger (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount > 0),
  transaction_type text not null check (transaction_type in ('verified_purchase','new_badge','milestone','challenge')),
  reference_id uuid not null,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists lokal_exp_consumer_idx on public.lokal_exp_ledger(consumer_id, created_at desc);

create table if not exists public.lokal_exp_rules (
  rule_key text primary key,
  amount integer not null check (amount >= 0),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.lokal_exp_rules(rule_key,amount) values
 ('first_verified_purchase',100),('verified_purchase',50),('new_badge',50)
on conflict (rule_key) do nothing;

create table if not exists public.lokal_rewards (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.umkm(id) on delete cascade,
  title text not null,
  description text not null default '',
  reward_type text not null default 'discount' check (reward_type in ('free_item','discount','bundle','other')),
  requirements jsonb not null default '{}'::jsonb,
  quantity integer check (quantity is null or quantity >= 0),
  remaining_quantity integer check (remaining_quantity is null or remaining_quantity >= 0),
  expires_at timestamptz,
  status text not null default 'draft' check (status in ('draft','active','paused','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lokal_reward_claims (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid not null references public.lokal_rewards(id) on delete restrict,
  consumer_id uuid not null references auth.users(id) on delete cascade,
  token_hash text unique not null,
  status text not null default 'claimed' check (status in ('claimed','redeemed','expired','cancelled')),
  claimed_at timestamptz not null default now(),
  redeemed_at timestamptz,
  expires_at timestamptz,
  unique (reward_id, consumer_id)
);
create index if not exists lokal_claims_consumer_idx on public.lokal_reward_claims(consumer_id, claimed_at desc);

create table if not exists public.lokal_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Profiles are created on signup; client cannot set progression fields because those live in ledger.
create or replace function public.lokal_create_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.lokal_profiles(user_id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1), 'Local Explorer'))
  on conflict (user_id) do nothing;
  return new;
end; $$;
insert into public.lokal_profiles(user_id, display_name)
select id, coalesce(nullif(raw_user_meta_data->>'display_name',''), split_part(email,'@',1), 'Local Explorer')
from auth.users on conflict (user_id) do nothing;
drop trigger if exists lokal_auth_user_profile on auth.users;
create trigger lokal_auth_user_profile after insert on auth.users
for each row execute procedure public.lokal_create_profile();

-- The Edge Function calls this with a verified JWT identity after hashing the one-time QR token.
create or replace function public.lokal_redeem_purchase(p_token_hash text, p_consumer_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.lokal_purchases%rowtype; b public.lokal_badges%rowtype; v public.lokal_badge_versions%rowtype;
        collected boolean := false; inserted_count integer := 0; first_purchase boolean := false; purchase_exp integer := 0; badge_exp integer := 0;
begin
  select * into p from public.lokal_purchases where token_hash = p_token_hash for update;
  if not found then raise exception 'QR_INVALID'; end if;
  if p.status <> 'issued' then raise exception 'QR_ALREADY_USED'; end if;
  if p.expires_at <= now() then
    update public.lokal_purchases set status='expired' where id=p.id;
    raise exception 'QR_EXPIRED';
  end if;
  if p.consumer_id is not null and p.consumer_id <> p_consumer_id then raise exception 'QR_INVALID'; end if;
  select lb.* into b from public.lokal_badges lb join public.umkm u on u.id=lb.business_id where lb.business_id=p.business_id and lb.is_active and u.is_published is true limit 1;
  if not found then raise exception 'BADGE_NOT_CONFIGURED'; end if;
  select * into v from public.lokal_badge_versions where badge_id=b.id order by version desc limit 1;
  if not found then raise exception 'BADGE_VERSION_MISSING'; end if;
  -- Serialize a consumer's first-purchase check across concurrent QR scans.
  perform 1 from auth.users where id=p_consumer_id for update;
  select not exists(select 1 from public.lokal_purchases where consumer_id=p_consumer_id and status='verified') into first_purchase;
  update public.lokal_purchases set status='verified', consumer_id=p_consumer_id, verified_at=now() where id=p.id;
  insert into public.lokal_badge_collections(consumer_id,badge_id,badge_version_id,purchase_id,business_id,design_snapshot)
  values(p_consumer_id,b.id,v.id,p.id,p.business_id,jsonb_build_object('design',v.design,'title',b.title,'rarity',b.rarity,'business_name',(select name from public.umkm where id=p.business_id),'version',v.version))
  on conflict (consumer_id,badge_id) do nothing;
  get diagnostics inserted_count = row_count;
  collected := inserted_count > 0;
  select amount into purchase_exp from public.lokal_exp_rules where rule_key=case when first_purchase then 'first_verified_purchase' else 'verified_purchase' end and enabled;
  if purchase_exp is null then purchase_exp := 0; end if;
  if purchase_exp > 0 then
    insert into public.lokal_exp_ledger(consumer_id,amount,transaction_type,reference_id,idempotency_key)
    values(p_consumer_id,purchase_exp,'verified_purchase',p.id,'purchase:'||p.id::text)
    on conflict (idempotency_key) do nothing;
  end if;
  if collected then
    select amount into badge_exp from public.lokal_exp_rules where rule_key='new_badge' and enabled;
    if badge_exp is null then badge_exp := 0; end if;
    if badge_exp > 0 then
      insert into public.lokal_exp_ledger(consumer_id,amount,transaction_type,reference_id,idempotency_key)
      values(p_consumer_id,badge_exp,'new_badge',b.id,'badge:'||p_consumer_id::text||':'||b.id::text)
      on conflict (idempotency_key) do nothing;
    end if;
  end if;
  insert into public.lokal_audit_log(actor_id,action,entity_type,entity_id,details)
  values(p_consumer_id,'purchase_verified','purchase',p.id,jsonb_build_object('business_id',p.business_id,'badge_collected',collected));
  return jsonb_build_object('purchase_id',p.id,'business_id',p.business_id,'badge_collected',collected,'badge_id',b.id,'badge_title',b.title,'rarity',b.rarity,'purchase_exp',purchase_exp,'badge_exp',case when collected then badge_exp else 0 end,'design',v.design);
end; $$;
revoke all on function public.lokal_redeem_purchase(text,uuid) from public, anon, authenticated;
grant execute on function public.lokal_redeem_purchase(text,uuid) to service_role;

alter table public.lokal_profiles enable row level security;
alter table public.lokal_badges enable row level security;
alter table public.lokal_badge_versions enable row level security;
alter table public.lokal_purchases enable row level security;
alter table public.lokal_badge_collections enable row level security;
alter table public.lokal_exp_ledger enable row level security;
alter table public.lokal_exp_rules enable row level security;
alter table public.lokal_rewards enable row level security;
alter table public.lokal_reward_claims enable row level security;
alter table public.lokal_audit_log enable row level security;

drop policy if exists "profiles read public or own" on public.lokal_profiles;
create policy "profiles read public or own" on public.lokal_profiles for select using (is_public or user_id=auth.uid());
drop policy if exists "profiles update own" on public.lokal_profiles;
create policy "profiles update own" on public.lokal_profiles for update using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "public active badges" on public.lokal_badges;
create policy "public active badges" on public.lokal_badges for select using (is_active);
drop policy if exists "seller manages own badges" on public.lokal_badges;
create policy "seller manages own badges" on public.lokal_badges for all using (exists(select 1 from public.umkm u where u.id=business_id and u.owner_id=auth.uid())) with check (exists(select 1 from public.umkm u where u.id=business_id and u.owner_id=auth.uid()));
drop policy if exists "public badge versions" on public.lokal_badge_versions;
create policy "public badge versions" on public.lokal_badge_versions for select using (exists(select 1 from public.lokal_badges b where b.id=badge_id and b.is_active));
drop policy if exists "seller manages badge versions" on public.lokal_badge_versions;
drop policy if exists "seller reads badge versions" on public.lokal_badge_versions;
create policy "seller reads badge versions" on public.lokal_badge_versions for select using (exists(select 1 from public.lokal_badges b join public.umkm u on u.id=b.business_id where b.id=badge_id and u.owner_id=auth.uid()));
drop policy if exists "seller inserts badge versions" on public.lokal_badge_versions;
create policy "seller inserts badge versions" on public.lokal_badge_versions for insert with check (exists(select 1 from public.lokal_badges b join public.umkm u on u.id=b.business_id where b.id=badge_id and u.owner_id=auth.uid()));
-- Badge versions are append-only: sellers can never rewrite or delete a version.
drop policy if exists "consumer reads own collections" on public.lokal_badge_collections;
create policy "consumer reads own collections" on public.lokal_badge_collections for select using (consumer_id=auth.uid());
drop policy if exists "consumer reads own exp" on public.lokal_exp_ledger;
create policy "consumer reads own exp" on public.lokal_exp_ledger for select using (consumer_id=auth.uid());
drop policy if exists "public active rewards" on public.lokal_rewards;
create policy "public active rewards" on public.lokal_rewards for select using (status='active');
drop policy if exists "seller manages own rewards" on public.lokal_rewards;
create policy "seller manages own rewards" on public.lokal_rewards for all using (exists(select 1 from public.umkm u where u.id=business_id and u.owner_id=auth.uid())) with check (exists(select 1 from public.umkm u where u.id=business_id and u.owner_id=auth.uid()));
drop policy if exists "consumer reads own claims" on public.lokal_reward_claims;
create policy "consumer reads own claims" on public.lokal_reward_claims for select using (consumer_id=auth.uid());
-- No client policies for purchase creation/verification, EXP writes, claims, or audit logs.
