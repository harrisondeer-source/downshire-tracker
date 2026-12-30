-- Shared rounds. The page can only reach the three functions below; the tables themselves are closed to it.
-- Knowing a round's 8-character code is what lets you see and change that round.
create schema if not exists golf;
create table if not exists golf.rounds(code text primary key, created_at timestamptz not null default now());
create sequence if not exists golf.seq;
create table if not exists golf.items(
  code text not null references golf.rounds(code) on delete cascade,
  key text not null, val jsonb, seq bigint not null, updated_at timestamptz not null default now(),
  primary key(code,key));
create index if not exists items_seq on golf.items(code,seq);
alter table golf.rounds enable row level security;
alter table golf.items enable row level security;
revoke all on schema golf from public;

-- new round: random code, no look-alike letters. At most 100 new rounds an hour, so the page can't be used to fill the database
create or replace function public.round_new() returns text language plpgsql volatile security definer set search_path='' as $$
declare a text:='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; b bytea;
begin
  if (select count(*) from golf.rounds where created_at>now()-interval '1 hour')>=100 then raise exception 'too many new rounds, try later'; end if;
  loop
    b:=decode(replace(gen_random_uuid()::text,'-',''),'hex'); c:='';
    -- bytes 6 and 8 of a uuid are partly fixed, so skip them
    for i in 0..9 loop if i not in (6,8) then c:=c||substr(a,1+get_byte(b,i)%32,1); end if; end loop;
    begin insert into golf.rounds(code) values(c); return c; exception when unique_violation then null; end;
  end loop;
end $$;

create or replace function public.round_pull(p_code text, p_since bigint default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from golf.rounds where code=p_code) then return null; end if;
  return (select jsonb_build_object('seq',coalesce(max(seq),p_since),'items',coalesce(jsonb_agg(jsonb_build_object('k',key,'v',val) order by seq),'[]'::jsonb))
    from golf.items where code=p_code and seq>p_since);
end $$;

create or replace function public.round_push(p_code text, p_items jsonb) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare i jsonb;
begin
  if not exists(select 1 from golf.rounds where code=p_code) then return false; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)>100 or length(p_items::text)>200000 then raise exception 'bad items'; end if;
  -- one writer at a time per round, so no phone can skip past a change that is still being saved
  perform pg_advisory_xact_lock(hashtextextended(p_code,0));
  for i in select * from jsonb_array_elements(p_items) loop
    if coalesce(i->>'k','') !~ '^(d:([0-9]|1[0-7])-[0-3]|n:[0-3]|out)$' or length((i->'v')::text)>8000 then raise exception 'bad item'; end if;
    insert into golf.items(code,key,val,seq) values(p_code,i->>'k',i->'v',nextval('golf.seq'))
      on conflict(code,key) do update set val=excluded.val,seq=excluded.seq,updated_at=now();
  end loop;
  return true;
end $$;

revoke all on function public.round_new(),public.round_pull(text,bigint),public.round_push(text,jsonb) from public;
grant execute on function public.round_new(),public.round_pull(text,bigint),public.round_push(text,jsonb) to anon,authenticated;
