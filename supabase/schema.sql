-- =========================================================
-- توّه: قاعدة البيانات (Supabase / Postgres)
-- شغّل الملف ده مرة واحدة من: Supabase → SQL Editor → New query → Run
--
-- الأمان:
--   - الزبون (anon) ما يقدر يقرا ولا يعدّل أي جدول مباشرة.
--   - الطلبات والزيارات تدخل فقط عن طريق دوال بتتحقق من الشكل والحجم.
--   - القراءة وتغيير حالة الطلب للأدمن فقط (جدول admins).
--   - الزبون يقدر يشوف حالة طلبه برقم الطلب + رقم جواله فقط.
-- =========================================================

-- ---------- الجداول ----------
create table if not exists public.orders (
  id          text primary key,
  created_at  timestamptz not null default now(),
  status      text not null default 'placed'
              check (status in ('placed','cutting','onway','done','cancelled')),
  phone       text,
  name        text,
  city        text,
  total       numeric(12,2),
  data        jsonb not null,
  log         jsonb not null default '[]'::jsonb
);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx   on public.orders (phone);

create table if not exists public.sessions (
  id          text primary key,          -- vid:sid
  vid         text not null,
  started_at  timestamptz not null,
  updated_at  timestamptz not null default now(),
  data        jsonb not null
);
create index if not exists sessions_started_idx on public.sessions (started_at desc);

create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  added_at    timestamptz not null default now()
);

alter table public.orders   enable row level security;
alter table public.sessions enable row level security;
alter table public.admins   enable row level security;

-- ما فيه صلاحيات مباشرة لغير الأدمن
revoke all on public.orders, public.sessions, public.admins from anon;
revoke all on public.orders, public.sessions, public.admins from authenticated;
grant select, update on public.orders   to authenticated;
grant select         on public.sessions to authenticated;
grant select         on public.admins   to authenticated;

-- ---------- مين أدمن ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists orders_admin_read   on public.orders;
drop policy if exists orders_admin_update on public.orders;
drop policy if exists sessions_admin_read on public.sessions;
drop policy if exists admins_self_read    on public.admins;
create policy orders_admin_read   on public.orders   for select to authenticated using (public.is_admin());
create policy orders_admin_update on public.orders   for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sessions_admin_read on public.sessions for select to authenticated using (public.is_admin());
create policy admins_self_read    on public.admins   for select to authenticated using (user_id = auth.uid());

-- ---------- تسجيل طلب (من صفحة الدفع) ----------
create or replace function public.place_order(o jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  oid   text := o->>'id';
  ph    text := left(coalesce(o #>> '{user,phone}', o #>> '{address,phone}', ''), 20);
  recent int;
begin
  if oid is null or oid !~ '^NJ[0-9]{6}-[A-Z0-9]{4,8}$' then raise exception 'bad order id'; end if;
  if pg_column_size(o) > 60000 then raise exception 'order too large'; end if;
  if jsonb_typeof(o->'items') <> 'array' or jsonb_array_length(o->'items') not between 1 and 60 then
    raise exception 'bad items';
  end if;
  -- حماية بسيطة من الإغراق: 30 طلب كحد أقصى في الساعة لنفس الجوال، و300 للمتجر كله
  if ph <> '' then
    select count(*) into recent from public.orders where phone = ph and created_at > now() - interval '1 hour';
    if recent >= 30 then raise exception 'too many orders'; end if;
  end if;
  select count(*) into recent from public.orders where created_at > now() - interval '1 hour';
  if recent >= 300 then raise exception 'busy'; end if;

  insert into public.orders (id, status, phone, name, city, total, data, log)
  values (
    oid, 'placed', nullif(ph, ''),
    left(o #>> '{user,name}', 80),
    left(o #>> '{address,city}', 60),
    case when (o #>> '{totals,total}') ~ '^[0-9]+(\.[0-9]+)?$' then (o #>> '{totals,total}')::numeric end,
    o - 'status' - 'log',
    jsonb_build_array(jsonb_build_object('s', 'placed', 't', (extract(epoch from now()) * 1000)::bigint))
  )
  on conflict (id) do nothing;
  return oid;
end $$;
revoke all on function public.place_order(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;

-- ---------- تسجيل الزيارات (من track.js) ----------
create or replace function public.track(sid text, vid text, s jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  t0 bigint;
begin
  if sid !~ '^s[a-z0-9]{4,16}$' or vid !~ '^v[a-z0-9]{6,24}$' then raise exception 'bad ids'; end if;
  if pg_column_size(s) > 16000 then raise exception 'session too large'; end if;
  t0 := case when (s->>'t') ~ '^[0-9]{12,14}$' then (s->>'t')::bigint else (extract(epoch from now()) * 1000)::bigint end;
  insert into public.sessions (id, vid, started_at, data, updated_at)
  values (vid || ':' || sid, vid, to_timestamp(t0 / 1000.0), s, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
end $$;
revoke all on function public.track(text, text, jsonb) from public;
grant execute on function public.track(text, text, jsonb) to anon, authenticated;

-- ---------- الزبون يتابع طلبه (رقم الطلب + الجوال) ----------
create or replace function public.order_status(p_id text, p_phone text)
returns table (status text, log jsonb) language sql stable security definer set search_path = public as $$
  select o.status, o.log from public.orders o where o.id = p_id and o.phone = p_phone;
$$;
revoke all on function public.order_status(text, text) from public;
grant execute on function public.order_status(text, text) to anon, authenticated;

-- ---------- الزبون يلغي طلبه (قبل ما يبدأ التقطيع فقط) ----------
create or replace function public.cancel_order(p_id text, p_phone text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.orders
     set status = 'cancelled',
         log = log || jsonb_build_array(jsonb_build_object('s', 'cancelled', 't', (extract(epoch from now()) * 1000)::bigint))
   where id = p_id and phone = p_phone and status = 'placed';
  return found;
end $$;
revoke all on function public.cancel_order(text, text) from public;
grant execute on function public.cancel_order(text, text) to anon, authenticated;

-- ---------- الأدمن يغيّر حالة الطلب ----------
create or replace function public.set_order_status(p_id text, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_status not in ('placed','cutting','onway','done','cancelled') then raise exception 'bad status'; end if;
  update public.orders
     set status = p_status,
         log = log || jsonb_build_array(jsonb_build_object('s', p_status, 't', (extract(epoch from now()) * 1000)::bigint))
   where id = p_id;
end $$;
revoke all on function public.set_order_status(text, text) from public;
grant execute on function public.set_order_status(text, text) to authenticated;

-- ---------- بعد ما تعمل حساب الأدمن من Authentication → Users ----------
-- insert into public.admins (user_id) select id from auth.users where email = 'admin@example.com';
