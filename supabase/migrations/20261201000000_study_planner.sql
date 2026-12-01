create table public.subjects (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  "createdAt" timestamptz not null default now(),
  "order" integer not null default 0,
  archived boolean not null default false
);

create table public.topics (
  id text primary key default gen_random_uuid()::text,
  "subjectId" text not null references public.subjects(id) on delete cascade,
  name text not null
);

create table public.tasks (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  "subjectId" text not null references public.subjects(id) on delete cascade,
  title text not null,
  "dueDate" text not null,
  "reminderTime" text,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  "createdAt" timestamptz not null default now(),
  priority text default 'medium' check (priority is null or priority in ('low', 'medium', 'high')),
  tags text,
  notes text,
  archived boolean not null default false,
  "completedAt" timestamptz,
  repeat text default 'none' check (repeat is null or repeat in ('none', 'daily', 'weekly', 'monthly'))
);

create table public.exams (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  "subjectId" text not null references public.subjects(id) on delete cascade,
  "examName" text not null,
  "examDate" text not null,
  "createdAt" timestamptz not null default now(),
  notes text,
  location text,
  "reminderTime" text,
  archived boolean not null default false
);

create table public."progressLogs" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  date text not null,
  "tasksCompleted" integer not null default 0 check ("tasksCompleted" >= 0)
);

create table public."pomodoroSessions" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  "subjectId" text references public.subjects(id) on delete set null,
  "startTime" timestamptz not null,
  "endTime" timestamptz not null,
  duration integer not null check (duration >= 0),
  "createdAt" timestamptz not null default now()
);

create table public.quizhistory (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  "questionCount" integer not null check ("questionCount" > 0),
  "questionType" text not null check ("questionType" in ('mcq', 'short', 'mixed')),
  "quizContent" text not null,
  "createdAt" timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0)
);

create table public."notesHistory" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  subject text,
  "noteType" text not null check ("noteType" in ('short', 'full')),
  "notesContent" text not null,
  "createdAt" timestamptz not null default now()
);

create table public."roadmapHistory" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  goal text not null,
  subject text,
  duration text,
  level text,
  "roadmapType" text not null check ("roadmapType" in ('quick', 'detailed')),
  "roadmapContent" text not null,
  "createdAt" timestamptz not null default now()
);

create table public."tutorHistory" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  subject text,
  level text,
  "explainType" text not null check ("explainType" in ('simple', 'deep', 'doubt')),
  "tutorContent" text not null,
  "createdAt" timestamptz not null default now()
);

create table public."userPlans" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null unique references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'premium')),
  status text not null default 'active' check (status in ('active', 'trial', 'cancelled', 'expired', 'past_due')),
  "aiCredits" integer not null default 10 check ("aiCredits" >= 0),
  "maxCredits" integer not null default 10 check ("maxCredits" >= 0),
  "renewalDate" timestamptz not null,
  "billingCycle" text not null default 'monthly' check ("billingCycle" in ('monthly', 'yearly')),
  "trialUsed" boolean not null default false,
  "stripeSubscriptionId" text unique
);

create table public."usageLogs" (
  id text primary key default gen_random_uuid()::text,
  "userId" uuid not null references auth.users(id) on delete cascade,
  "actionType" text not null,
  "creditsUsed" integer not null default 0 check ("creditsUsed" >= 0),
  "timestamp" timestamptz not null default now()
);

create table public."billingHistory" (
  id text primary key default gen_random_uuid()::text,
  "invoiceId" text not null,
  "stripeCheckoutSessionId" text unique,
  "userId" uuid not null references auth.users(id) on delete cascade,
  date text not null,
  amount text not null,
  "planName" text not null,
  cycle text not null
);

create table public."studyRooms" (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  description text,
  "membersCount" integer not null default 0 check ("membersCount" >= 0),
  "maxMembers" integer not null default 10 check ("maxMembers" > 0),
  "timerMode" text not null default 'work' check ("timerMode" in ('work', 'break')),
  "isPrivate" boolean not null default false,
  "inviteToken" text,
  "creatorId" text not null,
  "createdAt" timestamptz not null default now()
);

create function public.ensure_private_room_invite_token()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new."isPrivate" and new."inviteToken" is null then
    new."inviteToken" := gen_random_uuid()::text;
  elsif not new."isPrivate" then
    new."inviteToken" := null;
  end if;
  return new;
end;
$$;

create trigger "studyRooms_private_invite_token"
  before insert or update of "isPrivate", "inviteToken"
  on public."studyRooms"
  for each row execute function public.ensure_private_room_invite_token();

create table public."studyRoomMessages" (
  id text primary key default gen_random_uuid()::text,
  "roomId" text not null references public."studyRooms"(id) on delete cascade,
  "senderName" text not null,
  "senderId" text not null,
  message text not null,
  "timestamp" timestamptz not null default now(),
  "isSystem" boolean not null default false
);

create table public."studyRoomMembers" (
  id text primary key default gen_random_uuid()::text,
  "roomId" text not null references public."studyRooms"(id) on delete cascade,
  "userId" uuid not null references auth.users(id) on delete cascade,
  "userName" text not null,
  status text,
  "isFocusing" boolean not null default true,
  "lastActive" timestamptz not null default now(),
  unique ("roomId", "userId")
);

create index subjects_user_created_idx on public.subjects ("userId", "createdAt" desc);
create index subjects_user_order_idx on public.subjects ("userId", "order");
create index topics_subject_idx on public.topics ("subjectId");
create index tasks_user_due_idx on public.tasks ("userId", "dueDate" desc);
create index tasks_user_created_idx on public.tasks ("userId", "createdAt" desc);
create index tasks_user_status_idx on public.tasks ("userId", status);
create index exams_user_date_idx on public.exams ("userId", "examDate");
create index "progressLogs_user_date_idx" on public."progressLogs" ("userId", date desc);
create index "pomodoroSessions_user_created_idx" on public."pomodoroSessions" ("userId", "createdAt" desc);
create index quizhistory_user_created_idx on public.quizhistory ("userId", "createdAt" desc);
create index "notesHistory_user_created_idx" on public."notesHistory" ("userId", "createdAt" desc);
create index "roadmapHistory_user_created_idx" on public."roadmapHistory" ("userId", "createdAt" desc);
create index "tutorHistory_user_created_idx" on public."tutorHistory" ("userId", "createdAt" desc);
create index "usageLogs_user_timestamp_idx" on public."usageLogs" ("userId", "timestamp" desc);
create index "billingHistory_user_date_idx" on public."billingHistory" ("userId", date desc);
create index "studyRooms_created_idx" on public."studyRooms" ("createdAt" desc);
create unique index "studyRooms_inviteToken_unique_idx"
  on public."studyRooms" ("inviteToken")
  where "inviteToken" is not null;
create index "studyRoomMessages_room_timestamp_idx" on public."studyRoomMessages" ("roomId", "timestamp");
create index "studyRoomMembers_room_lastActive_idx" on public."studyRoomMembers" ("roomId", "lastActive");

alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.tasks enable row level security;
alter table public.exams enable row level security;
alter table public."progressLogs" enable row level security;
alter table public."pomodoroSessions" enable row level security;
alter table public.quizhistory enable row level security;
alter table public."notesHistory" enable row level security;
alter table public."roadmapHistory" enable row level security;
alter table public."tutorHistory" enable row level security;
alter table public."userPlans" enable row level security;
alter table public."usageLogs" enable row level security;
alter table public."billingHistory" enable row level security;
alter table public."studyRooms" enable row level security;
alter table public."studyRoomMessages" enable row level security;
alter table public."studyRoomMembers" enable row level security;

create policy "subjects_owner_all" on public.subjects for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "topics_owner_all" on public.topics for all to authenticated
  using (exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()))
  with check (exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()));
create policy "tasks_owner_all" on public.tasks for all to authenticated
  using ("userId" = auth.uid() and exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()))
  with check ("userId" = auth.uid() and exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()));
create policy "exams_owner_all" on public.exams for all to authenticated
  using ("userId" = auth.uid() and exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()))
  with check ("userId" = auth.uid() and exists (select 1 from public.subjects s where s.id = "subjectId" and s."userId" = auth.uid()));

create policy "progressLogs_owner_all" on public."progressLogs" for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "pomodoroSessions_owner_all" on public."pomodoroSessions" for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "quizhistory_owner_all" on public.quizhistory for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "notesHistory_owner_all" on public."notesHistory" for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "roadmapHistory_owner_all" on public."roadmapHistory" for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "tutorHistory_owner_all" on public."tutorHistory" for all to authenticated
  using ("userId" = auth.uid()) with check ("userId" = auth.uid());
create policy "userPlans_owner_read" on public."userPlans" for select to authenticated
  using ("userId" = auth.uid());
create policy "usageLogs_owner_read" on public."usageLogs" for select to authenticated
  using ("userId" = auth.uid());
create policy "billingHistory_owner_read" on public."billingHistory" for select to authenticated
  using ("userId" = auth.uid());

create function public.is_study_room_member(target_room_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1 from public."studyRoomMembers" m
    where m."roomId" = target_room_id and m."userId" = auth.uid()
  );
$$;

create policy "studyRooms_visible_to_members" on public."studyRooms" for select to authenticated
  using (not "isPrivate" or "creatorId" = auth.uid()::text or public.is_study_room_member(id));
create policy "studyRooms_owner_insert" on public."studyRooms" for insert to authenticated
  with check ("creatorId" = auth.uid()::text);
create policy "studyRooms_owner_update" on public."studyRooms" for update to authenticated
  using ("creatorId" = auth.uid()::text) with check ("creatorId" = auth.uid()::text);
create policy "studyRooms_owner_delete" on public."studyRooms" for delete to authenticated
  using ("creatorId" = auth.uid()::text);

create policy "studyRoomMessages_visible_to_room" on public."studyRoomMessages" for select to authenticated
  using (exists (
    select 1 from public."studyRooms" r
    where r.id = "roomId" and (
      not r."isPrivate" or r."creatorId" = auth.uid()::text
      or public.is_study_room_member(r.id)
    )
  ));
create policy "studyRoomMessages_member_insert" on public."studyRoomMessages" for insert to authenticated
  with check (
    "senderId" = auth.uid()::text and exists (
      select 1 from public."studyRooms" r
      where r.id = "roomId" and (
        not r."isPrivate" or r."creatorId" = auth.uid()::text
        or public.is_study_room_member(r.id)
      )
    ) and exists (
      select 1 from public."studyRoomMembers" m
      where m."roomId" = public."studyRoomMessages"."roomId"
        and m."userId" = auth.uid()
    )
  );
create policy "studyRoomMessages_sender_update" on public."studyRoomMessages" for update to authenticated
  using ("senderId" = auth.uid()::text)
  with check ("senderId" = auth.uid()::text);
create policy "studyRoomMessages_sender_delete" on public."studyRoomMessages" for delete to authenticated
  using ("senderId" = auth.uid()::text);

create policy "studyRoomMembers_visible_to_room" on public."studyRoomMembers" for select to authenticated
  using (exists (
    select 1 from public."studyRooms" r
    where r.id = "roomId" and (
      not r."isPrivate" or r."creatorId" = auth.uid()::text
      or public.is_study_room_member(r.id)
    )
  ) or "userId" = auth.uid());
create policy "studyRoomMembers_owner_insert" on public."studyRoomMembers" for insert to authenticated
  with check (
    "userId" = auth.uid() and exists (
      select 1 from public."studyRooms" r
      where r.id = "roomId" and (not r."isPrivate" or r."creatorId" = auth.uid()::text)
    )
  );
create policy "studyRoomMembers_owner_update" on public."studyRoomMembers" for update to authenticated
  using ("userId" = auth.uid())
  with check (
    "userId" = auth.uid() and exists (
      select 1 from public."studyRooms" r
      where r.id = "roomId" and (
        not r."isPrivate" or r."creatorId" = auth.uid()::text
        or public.is_study_room_member(r.id)
      )
    )
  );
create policy "studyRoomMembers_owner_delete" on public."studyRoomMembers" for delete to authenticated
  using ("userId" = auth.uid());

create function public.update_study_room_member_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public."studyRooms"
      set "membersCount" = "membersCount" + 1
      where id = new."roomId";
    return new;
  end if;

  update public."studyRooms"
    set "membersCount" = greatest(0, "membersCount" - 1)
    where id = old."roomId";
  return old;
end;
$$;

create trigger "studyRoomMembers_count_insert"
  after insert on public."studyRoomMembers"
  for each row execute function public.update_study_room_member_count();
create trigger "studyRoomMembers_count_delete"
  after delete on public."studyRoomMembers"
  for each row execute function public.update_study_room_member_count();

create function public.enforce_study_room_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  room_row public."studyRooms"%rowtype;
begin
  if auth.uid() is null or new."userId" <> auth.uid() then
    raise exception 'Members may only join as the authenticated user';
  end if;
  if tg_op = 'UPDATE' and (
    new."userId" <> old."userId" or new."roomId" <> old."roomId"
  ) then
    raise exception 'Room membership identity cannot be changed';
  end if;

  select * into room_row
    from public."studyRooms"
    where id = new."roomId"
    for update;
  if not found then
    raise exception 'Study room not found';
  end if;
  if not exists (
    select 1 from public."studyRoomMembers" m
    where m."roomId" = new."roomId" and m."userId" = new."userId"
  ) and room_row."membersCount" >= room_row."maxMembers" then
    raise exception 'Study room is full';
  end if;
  return new;
end;
$$;

create trigger "studyRoomMembers_enforce_capacity"
  before insert or update on public."studyRoomMembers"
  for each row execute function public.enforce_study_room_capacity();

create function public.join_private_study_room(
  target_room_id text,
  invite_token text,
  member_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if member_name is null or length(trim(member_name)) = 0 then
    raise exception 'A member name is required';
  end if;
  if not exists (
    select 1 from public."studyRooms" r
    where r.id = target_room_id
      and r."isPrivate"
      and r."inviteToken" = invite_token
  ) then
    raise exception 'Invalid or expired study room invitation';
  end if;

  insert into public."studyRoomMembers" (
    "roomId", "userId", "userName", status, "isFocusing", "lastActive"
  ) values (
    target_room_id, auth.uid(), trim(member_name), 'Focusing: Just joined the room', true, now()
  )
  on conflict ("roomId", "userId") do update
    set "userName" = excluded."userName",
        status = excluded.status,
        "isFocusing" = excluded."isFocusing",
        "lastActive" = excluded."lastActive";
end;
$$;

create function public.prune_inactive_room_members(target_room_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer;
begin
  if not exists (
    select 1 from public."studyRooms" r
    where r.id = target_room_id
      and (
        not r."isPrivate" or r."creatorId" = auth.uid()::text
        or public.is_study_room_member(r.id)
      )
  ) then
    raise exception 'Room not found or access denied';
  end if;

  delete from public."studyRoomMembers"
    where "roomId" = target_room_id
      and "lastActive" < now() - interval '40 seconds';
  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;

grant execute on function public.prune_inactive_room_members(text) to authenticated;

create function public.get_or_create_user_plan()
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public."userPlans" (
    "userId", plan, status, "aiCredits", "maxCredits", "renewalDate", "billingCycle"
  ) values (
    auth.uid(), 'free', 'active', 10, 10, now() + interval '1 month', 'monthly'
  ) on conflict ("userId") do nothing;

  if exists (
    select 1 from public."userPlans"
    where "userId" = auth.uid() and "renewalDate" <= now()
  ) then
    insert into public."usageLogs" ("userId", "actionType", "creditsUsed")
      select auth.uid(),
        case when status = 'trial' then 'Free Trial Expired' else 'Monthly Credit Allowance Reset' end,
        0
      from public."userPlans"
      where "userId" = auth.uid();
    update public."userPlans"
      set plan = case when status = 'trial' then 'free' else plan end,
          "aiCredits" = case when status = 'trial' then 10 else "maxCredits" end,
          "maxCredits" = case when status = 'trial' then 10 else "maxCredits" end,
          "renewalDate" = case
            when "billingCycle" = 'yearly' then now() + interval '1 year'
            else now() + interval '1 month'
          end,
          status = 'active',
          "billingCycle" = case when status = 'trial' then 'monthly' else "billingCycle" end
      where "userId" = auth.uid();
  end if;

  return query select * from public."userPlans" where "userId" = auth.uid();
end;
$$;

create function public.deduct_ai_credits(credits_to_deduct integer, action_type text)
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_plan public."userPlans"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if credits_to_deduct <= 0 or action_type is null or length(trim(action_type)) = 0 then
    raise exception 'Invalid credit deduction request';
  end if;

  perform public.get_or_create_user_plan();
  update public."userPlans"
    set "aiCredits" = "aiCredits" - credits_to_deduct
    where "userId" = auth.uid() and "aiCredits" >= credits_to_deduct
    returning * into updated_plan;
  if not found then
    raise exception 'Insufficient AI credits';
  end if;

  insert into public."usageLogs" ("userId", "actionType", "creditsUsed")
    values (auth.uid(), action_type, credits_to_deduct);
  return next updated_plan;
end;
$$;

create function public.activate_user_trial()
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_plan public."userPlans"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  perform public.get_or_create_user_plan();
  update public."userPlans"
    set plan = 'pro',
        status = 'trial',
        "aiCredits" = 500,
        "maxCredits" = 500,
        "renewalDate" = now() + interval '7 days',
        "billingCycle" = 'monthly',
        "trialUsed" = true
    where "userId" = auth.uid()
      and plan = 'free'
      and status = 'active'
      and not "trialUsed"
    returning * into updated_plan;
  if not found then
    raise exception 'Trial is unavailable for this account';
  end if;

  insert into public."usageLogs" ("userId", "actionType", "creditsUsed")
    values (auth.uid(), '7-Day Scholar Pro Trial Activated', 0);
  return next updated_plan;
end;
$$;

create function public.downgrade_user_plan()
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_plan public."userPlans"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  perform public.get_or_create_user_plan();
  update public."userPlans"
    set plan = 'free',
        status = 'active',
        "maxCredits" = 10,
        "aiCredits" = least("aiCredits", 10),
        "billingCycle" = 'monthly',
        "renewalDate" = now() + interval '1 month'
    where "userId" = auth.uid() and "stripeSubscriptionId" is null
    returning * into updated_plan;
  if not found then
    raise exception 'Cancel the Stripe subscription before changing to the free plan';
  end if;
  return next updated_plan;
end;
$$;

revoke all on function public.get_or_create_user_plan() from public;
revoke all on function public.deduct_ai_credits(integer, text) from public;
revoke all on function public.activate_user_trial() from public;
revoke all on function public.downgrade_user_plan() from public;
grant execute on function public.get_or_create_user_plan() to authenticated;
grant execute on function public.deduct_ai_credits(integer, text) to authenticated;
grant execute on function public.activate_user_trial() to authenticated;
grant execute on function public.downgrade_user_plan() to authenticated;
revoke all on function public.prune_inactive_room_members(text) from public;
grant execute on function public.prune_inactive_room_members(text) to authenticated;
revoke all on function public.is_study_room_member(text) from public;
grant execute on function public.is_study_room_member(text) to authenticated;
revoke all on function public.join_private_study_room(text, text, text) from public;
grant execute on function public.join_private_study_room(text, text, text) to authenticated;
revoke all on function public.update_study_room_member_count() from public;
revoke all on function public.enforce_study_room_capacity() from public;
revoke all on function public.ensure_private_room_invite_token() from public;

grant select, insert, update, delete on
  public.subjects,
  public.topics,
  public.tasks,
  public.exams,
  public."progressLogs",
  public."pomodoroSessions",
  public.quizhistory,
  public."notesHistory",
  public."roadmapHistory",
  public."tutorHistory",
  public."userPlans",
  public."usageLogs",
  public."billingHistory",
  public."studyRooms",
  public."studyRoomMessages",
  public."studyRoomMembers"
to authenticated;
grant all on public."userPlans", public."billingHistory" to service_role;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['studyRooms', 'studyRoomMessages', 'studyRoomMembers']
    loop
      begin
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      exception when duplicate_object then
        null;
      end;
    end loop;
  end if;
end;
$$;
