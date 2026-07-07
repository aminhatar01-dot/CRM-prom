create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invited_email text not null,
  role public.organization_role not null default 'member',
  token_hash text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid references auth.users(id) on delete set null,
  accepted_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger touch_organization_invitations_updated_at
  before update on public.organization_invitations
  for each row execute function public.touch_updated_at();

alter table public.organization_invitations enable row level security;

create policy "Admins can read invitations"
on public.organization_invitations for select
using (public.is_org_admin(organization_id));

create policy "Invited users can read own pending invitations"
on public.organization_invitations for select
using (
  lower(invited_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  and status = 'pending'
);

create policy "Admins can create invitations"
on public.organization_invitations for insert
with check (public.is_org_admin(organization_id));

create policy "Admins can update invitations"
on public.organization_invitations for update
using (public.is_org_admin(organization_id))
with check (public.is_org_admin(organization_id));

create index organization_invitations_org_idx
  on public.organization_invitations(organization_id, status, created_at desc);

create index organization_invitations_email_idx
  on public.organization_invitations(lower(invited_email), status);

create unique index organization_invitations_pending_unique_idx
  on public.organization_invitations(organization_id, lower(invited_email))
  where status = 'pending';

create or replace function public.accept_organization_invitation(p_token text)
returns table (
  organization_id uuid,
  role public.organization_role
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  invitation public.organization_invitations%rowtype;
begin
  if current_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  if current_email = '' then
    raise exception using errcode = '42501', message = 'Confirmed email required';
  end if;

  select *
  into invitation
  from public.organization_invitations
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and status = 'pending'
    and expires_at > now()
  for update;

  if invitation.id is null then
    raise exception using errcode = 'P0002', message = 'Invitation not found or expired';
  end if;

  if lower(invitation.invited_email) <> current_email then
    raise exception using errcode = '42501', message = 'Invitation belongs to a different email';
  end if;

  insert into public.organization_members (organization_id, user_id, role)
  values (invitation.organization_id, current_user_id, invitation.role)
  on conflict (organization_id, user_id) do update
    set role = excluded.role;

  update public.organization_invitations
  set status = 'accepted',
      accepted_by = current_user_id,
      accepted_at = now()
  where id = invitation.id;

  return query select invitation.organization_id, invitation.role;
end;
$$;

revoke all on function public.accept_organization_invitation(text) from public;
grant execute on function public.accept_organization_invitation(text) to authenticated;

grant select, insert, update on public.organization_invitations to authenticated;
grant all on public.organization_invitations to service_role;
