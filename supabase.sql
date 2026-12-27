-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists pp_trees (
  code text primary key, name text not null, key_hash bytea not null,
  style jsonb not null default '{"color":"forest","topper":"parol","lights":"colorful","ornaments":"glass","floor":"snow"}',
  created timestamptz not null default now(), force_open boolean not null default false);
create table if not exists pp_gifts (
  id bigint generated always as identity primary key,
  code text not null references pp_trees on delete cascade,
  sender text not null default '', message text not null,
  created timestamptz not null default now(), opened boolean not null default false);
create table if not exists pp_visits (id int primary key, n bigint not null);
alter table pp_visits enable row level security;
-- no policies: the tables can only be reached through pp_api below
alter table pp_trees enable row level security;
alter table pp_gifts enable row level security;

create or replace function pp_random(n int) returns text language sql volatile set search_path = public as $$
  select string_agg(substr('23456789abcdefghjkmnpqrstuvwxyz', 1 + get_byte(sha256(convert_to(gen_random_uuid()::text,'utf8')),0) % 31, 1), '')
  from generate_series(1, n) $$;

create or replace function pp_api(path text, key text default '', body jsonb default null, method text default 'GET')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p text[] := string_to_array(path, '/'); t pp_trees; c text; k text; owner boolean := false;
  opens timestamptz; open_now boolean; msg text;
begin
  if path = 'time' then return jsonb_build_object('now', floor(extract(epoch from clock_timestamp())*1000)); end if;
  if path = 'visits' then
    if method = 'POST' then
      insert into pp_visits values (1, 1) on conflict (id) do update set n = pp_visits.n + 1;
    end if;
    return jsonb_build_object('visits', coalesce((select n from pp_visits where id = 1), 0));
  end if;
  if path = 'trees' then
    c := left(btrim(coalesce(body->>'name','')), 24);
    if c = '' then raise exception 'empty'; end if;
    k := pp_random(8); msg := c; c := pp_random(6);
    insert into pp_trees(code, name, key_hash) values (c, msg, sha256(convert_to(k,'utf8')));
    return jsonb_build_object('code', c, 'access', upper(left(k,4)||'-'||right(k,4)));
  end if;
  select * into t from pp_trees where code = lower(p[2]) for update;
  if not found then raise exception 'notfound'; end if;
  if coalesce(key,'') <> '' then
    owner := t.key_hash = sha256(convert_to(regexp_replace(lower(key),'[^a-z0-9]','','g'),'utf8'));
    if not owner then raise exception 'wrongkey'; end if;
  end if;
  -- January 1, Philippine time (at once if made on January 1, or force_open is ticked)
  opens := case when t.force_open or to_char(t.created at time zone 'Asia/Manila','MMDD') = '0101' then t.created
    else make_timestamptz(extract(year from t.created at time zone 'Asia/Manila')::int + 1, 1, 1, 0, 0, 0, 'Asia/Manila') end;
  open_now := now() >= opens;

  if p[3] is null then
    return jsonb_build_object('code', t.code, 'name', t.name, 'style', t.style, 'owner', owner, 'unlocked', open_now,
      'created', floor(extract(epoch from t.created)*1000), 'unlockAt', floor(extract(epoch from opens)*1000),
      'gifts', coalesce((select jsonb_agg(case when owner and open_now
          then jsonb_build_object('id', g.id, 'opened', g.opened, 'sender', g.sender, 'message', g.message, 'created', floor(extract(epoch from g.created)*1000))
          else jsonb_build_object('id', g.id, 'opened', owner and g.opened) || case when owner then jsonb_build_object('sender', g.sender) else '{}'::jsonb end end order by g.id)
        from pp_gifts g where g.code = t.code), '[]'));
  end if;
  if p[3] = 'gifts' and p[4] is null and method = 'POST' then
    msg := left(btrim(coalesce(body->>'message','')), 1000);
    if msg = '' then raise exception 'empty'; end if;
    if (select count(*) from pp_gifts g where g.code = t.code) >= 200 then raise exception 'full'; end if;
    insert into pp_gifts(code, sender, message) values (t.code, left(btrim(coalesce(body->>'sender','')), 30), msg);
    return '{"ok":true}';
  end if;
  if not owner then raise exception 'wrongkey'; end if;
  if p[3] = 'style' then
    if jsonb_typeof(body->'style') is distinct from 'object' or length((body->'style')::text) > 300 then raise exception 'bad'; end if;
    update pp_trees set style = body->'style' where code = t.code;
  elsif p[5] = 'open' then
    if not open_now then raise exception 'locked'; end if;
    update pp_gifts g set opened = true where g.id = p[4]::bigint and g.code = t.code;
  elsif method = 'DELETE' then
    delete from pp_gifts g where g.id = p[4]::bigint and g.code = t.code;
  else raise exception 'notfound';
  end if;
  return '{"ok":true}';
end $$;

revoke all on function pp_random(int) from public, anon, authenticated;
grant execute on function pp_api(text, text, jsonb, text) to anon;
