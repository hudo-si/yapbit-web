begin;

-- Only keyed digests and counters. Expire idle rows on the next reservation.
create table if not exists public.api_usage (
  bucket text primary key,
  expires_at timestamptz not null,
  used integer not null check (used > 0)
);
create index if not exists api_usage_expiry on public.api_usage(expires_at);
alter table public.api_usage enable row level security;
revoke all on public.api_usage from public, anon, authenticated;

-- A rejected request rolls back every counter, including the shared daily budget.
create or replace function public.reserve_api_usage(limits jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  item record;
  instant timestamptz := statement_timestamp();
  deadline timestamptz;
begin
  if jsonb_array_length(limits) not between 1 and 8 then
    raise exception 'Invalid reservation';
  end if;
  delete from public.api_usage where expires_at <= instant;
  for item in
    select * from jsonb_to_recordset(limits) as b(bucket text, seconds int, ceiling int, units int)
    order by bucket
  loop
    if item.seconds not in (60, 600, 3600, 86400) or item.units <= 0
       or item.ceiling is null or item.units > item.ceiling then
      raise exception using errcode = 'PT429', message = 'Limit reached';
    end if;
    deadline := to_timestamp((floor(extract(epoch from instant) / item.seconds) + 1) * item.seconds);
    insert into public.api_usage as usage (bucket, expires_at, used)
    values (item.bucket, deadline, item.units)
    on conflict (bucket) do update
      set used = usage.used + excluded.used
      where usage.used <= item.ceiling - excluded.used;
    if not found then
      raise exception using errcode = 'PT429', message = 'Limit reached';
    end if;
  end loop;
  return true;
end;
$$;

revoke execute on function public.reserve_api_usage(jsonb) from public, anon, authenticated;
grant execute on function public.reserve_api_usage(jsonb) to service_role;

-- Refresh the API's function and table cache after commit.
notify pgrst, 'reload schema';

commit;
