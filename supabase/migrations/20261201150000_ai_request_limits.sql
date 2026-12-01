create table public.ai_request_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  utc_day date not null,
  daily_requests integer not null default 0,
  minute_requests timestamptz[] not null default '{}'
);

alter table public.ai_request_limits enable row level security;

revoke all on public.ai_request_limits
  from public, anon, authenticated, service_role;

create or replace function public.consume_ai_request_limit(
  p_user_id uuid,
  p_per_minute_limit integer,
  p_per_day_limit integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  request_time timestamptz;
  utc_day_start timestamptz;
  current_utc_day date;
  current_daily_requests integer;
  recent_minute_requests timestamptz[];
begin
  if p_user_id is null
    or p_per_minute_limit is null
    or p_per_day_limit is null
    or p_per_minute_limit < 1
    or p_per_day_limit < 1
  then
    raise exception using
      errcode = '22023',
      message = 'Invalid AI request limit parameters';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(p_user_id::text, 0)
  );

  request_time := clock_timestamp();
  current_utc_day := (request_time at time zone 'UTC')::date;
  utc_day_start :=
    date_trunc('day', request_time at time zone 'UTC') at time zone 'UTC';

  insert into public.ai_request_limits (user_id, utc_day)
    values (p_user_id, current_utc_day)
    on conflict (user_id) do nothing;

  select utc_day, daily_requests, minute_requests
    into current_utc_day, current_daily_requests, recent_minute_requests
    from public.ai_request_limits
    where user_id = p_user_id
    for update;

  if current_utc_day <> (request_time at time zone 'UTC')::date then
    current_daily_requests := 0;
  end if;

  select coalesce(
    array_agg(recent.minute_request order by recent.minute_request),
    '{}'::timestamptz[]
  )
    into recent_minute_requests
    from unnest(recent_minute_requests) as recent(minute_request)
    where recent.minute_request >= request_time - interval '1 minute';

  if current_daily_requests >= p_per_day_limit then
    return query
      select false,
        greatest(
          1,
          ceil(extract(epoch from (utc_day_start + interval '1 day' - request_time)))::integer
        );
    return;
  end if;

  if coalesce(array_length(recent_minute_requests, 1), 0) >= p_per_minute_limit then
    return query
      select false,
        greatest(
          1,
          ceil(extract(epoch from (recent_minute_requests[1] + interval '1 minute' - request_time)))::integer
        );
    return;
  end if;

  update public.ai_request_limits
    set utc_day = (request_time at time zone 'UTC')::date,
        daily_requests = current_daily_requests + 1,
        minute_requests = array_append(recent_minute_requests, request_time)
    where user_id = p_user_id;

  return query select true, 0;
end;
$$;

revoke all on function public.consume_ai_request_limit(uuid, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_ai_request_limit(uuid, integer, integer)
  to service_role;
