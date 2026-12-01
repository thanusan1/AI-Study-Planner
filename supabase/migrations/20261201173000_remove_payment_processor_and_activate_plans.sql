drop function if exists public.activate_premium_plan();
drop function if exists public.activate_user_trial();

create function public.activate_plan_without_payment(target_plan text)
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
declare
  current_plan public."userPlans"%rowtype;
  updated_plan public."userPlans"%rowtype;
  monthly_credits integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if target_plan is null or target_plan not in ('pro', 'premium') then
    raise exception 'Invalid plan';
  end if;

  perform public.get_or_create_user_plan();
  select * into current_plan
    from public."userPlans"
    where "userId" = auth.uid()
    for update;

  if current_plan."stripeSubscriptionId" is not null then
    raise exception 'Cancel the existing paid subscription before changing plans';
  end if;

  if current_plan.plan = target_plan then
    return next current_plan;
    return;
  end if;

  monthly_credits := case when target_plan = 'pro' then 500 else 3000 end;
  update public."userPlans"
    set plan = target_plan,
        status = 'active',
        "aiCredits" = monthly_credits,
        "maxCredits" = monthly_credits,
        "renewalDate" = now() + interval '1 month',
        "billingCycle" = 'monthly'
    where "userId" = auth.uid()
      and "stripeSubscriptionId" is null
    returning * into updated_plan;
  if not found then
    raise exception 'Unable to activate the selected plan';
  end if;

  insert into public."usageLogs" ("userId", "actionType", "creditsUsed")
    values (
      auth.uid(),
      case when target_plan = 'pro'
        then 'Complimentary Scholar Pro Activated'
        else 'Complimentary Premium Activated'
      end,
      0
    );

  return next updated_plan;
end;
$$;

create or replace function public.downgrade_user_plan()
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
    where "userId" = auth.uid()
      and "stripeSubscriptionId" is null
    returning * into updated_plan;
  if not found then
    raise exception 'Cancel the existing paid subscription before changing plans';
  end if;
  return next updated_plan;
end;
$$;

revoke all on function public.activate_plan_without_payment(text) from public;
grant execute on function public.activate_plan_without_payment(text) to authenticated;
