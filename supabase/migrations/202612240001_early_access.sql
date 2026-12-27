begin;

create table public.early_access_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  referral_code uuid not null unique default gen_random_uuid(),
  referred_by uuid references public.early_access_members(user_id) on delete set null,
  joined_at timestamptz not null default now(),
  constraint no_self_referral check (user_id <> referred_by)
);

create index early_access_referrer on public.early_access_members(referred_by);
alter table public.early_access_members enable row level security;
revoke all on public.early_access_members from public, anon, authenticated;

-- Only Auth can create a membership. Resolve the invitation once, on confirmation.
create function public.enroll_verified_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation text := lower(new.raw_user_meta_data ->> 'yapbit_ref');
  inviter uuid;
begin
  if new.email_confirmed_at is null or new.email is null or new.is_anonymous
     or new.deleted_at is not null then
    return new;
  end if;

  if invitation ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select m.user_id into inviter
    from public.early_access_members m
    join auth.users u on u.id = m.user_id
    where m.referral_code = invitation::uuid and m.user_id <> new.id
      and u.email_confirmed_at is not null and u.deleted_at is null;
  end if;

  insert into public.early_access_members (user_id, referred_by)
  values (new.id, inviter)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.enroll_verified_member() from public, anon, authenticated;
create trigger yapbit_verified_signup
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.enroll_verified_member();

-- Previously verified users get their own link without retroactive credit.
insert into public.early_access_members (user_id)
select id from auth.users
where email is not null and email_confirmed_at is not null
  and not is_anonymous and deleted_at is null
on conflict (user_id) do nothing;

-- Return only the caller's code and aggregate. Invitee identities stay private.
create function public.early_access_progress()
returns table (referral_code uuid, verified_invites bigint)
language sql stable security definer
set search_path = ''
as $$
  select me.referral_code, (
    select count(*)
    from public.early_access_members invited
    join auth.users person on person.id = invited.user_id
    where invited.referred_by = me.user_id
      and person.email_confirmed_at is not null and person.email is not null
      and not person.is_anonymous and person.deleted_at is null
  )
  from public.early_access_members me
  join auth.users owner_account on owner_account.id = me.user_id
  where me.user_id = auth.uid() and owner_account.email_confirmed_at is not null
    and owner_account.email is not null and not owner_account.is_anonymous
    and owner_account.deleted_at is null;
$$;

revoke execute on function public.early_access_progress() from public, anon;
grant execute on function public.early_access_progress() to authenticated;

commit;
