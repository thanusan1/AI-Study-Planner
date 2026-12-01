create function public.activate_premium_plan()
returns setof public."userPlans"
language plpgsql
security definer
set search_path = public
as $$
declare
  current_plan public."userPlans"%rowtype;
  updated_plan public."userPlans"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  perform public.get_or_create_user_plan();
  select * into current_plan
    from public."userPlans"
    where "userId" = auth.uid()
    for update;

  if current_plan."stripeSubscriptionId" is not null then
    raise exception 'Cancel the active subscription before activating complimentary Premium';
  end if;

  if current_plan.plan = 'premium' then
    return next current_plan;
    return;
  end if;

  update public."userPlans"
    set plan = 'premium',
        status = 'active',
        "aiCredits" = 3000,
        "maxCredits" = 3000,
        "renewalDate" = now() + interval '1 month',
        "billingCycle" = 'monthly'
    where "userId" = auth.uid()
      and "stripeSubscriptionId" is null
    returning * into updated_plan;
  if not found then
    raise exception 'Unable to activate Premium for this account';
  end if;

  insert into public."usageLogs" ("userId", "actionType", "creditsUsed")
    values (auth.uid(), 'Complimentary Premium Activated', 0);

  return next updated_plan;
end;
$$;

revoke all on function public.activate_premium_plan() from public;
grant execute on function public.activate_premium_plan() to authenticated;
