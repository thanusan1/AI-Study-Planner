import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const appUrl = Deno.env.get("APP_URL");
const appBaseUrl = appUrl?.replace(/\/+$/, "");
const appOrigin = appBaseUrl ? new URL(appBaseUrl).origin : "null";
const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": appOrigin,
};

const requiredEnv = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required server environment variable: ${name}`);
  return value;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: corsHeaders });
  }

  try {
    if (!appBaseUrl) throw new Error("Missing required server environment variable: APP_URL");
    const origin = request.headers.get("origin");
    if (origin && origin !== appOrigin) {
      return Response.json({ error: "Origin is not allowed." }, { status: 403, headers: corsHeaders });
    }

    const authorization = request.headers.get("authorization");
    if (!authorization) {
      return Response.json({ error: "Authentication required." }, { status: 401, headers: corsHeaders });
    }

    const userClient = createClient(
      requiredEnv("SUPABASE_URL"),
      requiredEnv("SUPABASE_ANON_KEY"),
      { global: { headers: { authorization } } },
    );
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return Response.json({ error: "Authentication required." }, { status: 401, headers: corsHeaders });
    }

    const adminClient = createClient(
      requiredEnv("SUPABASE_URL"),
      requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: currentPlan, error: currentPlanError } = await adminClient
      .from("userPlans")
      .select("stripeSubscriptionId")
      .eq("userId", user.id)
      .maybeSingle();
    if (currentPlanError) throw currentPlanError;
    if (!currentPlan) throw new Error("No subscription plan was found for this account.");

    if (currentPlan.stripeSubscriptionId) {
      const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));
      const subscription = await stripe.subscriptions.retrieve(currentPlan.stripeSubscriptionId);
      if (subscription.status !== "canceled") {
        await stripe.subscriptions.cancel(subscription.id);
      }
    }

    const { data: updatedPlan, error: updateError } = await adminClient
      .from("userPlans")
      .update({
        plan: "free",
        status: "active",
        aiCredits: 10,
        maxCredits: 10,
        renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        billingCycle: "monthly",
        stripeSubscriptionId: null,
      })
      .eq("userId", user.id)
      .select("*")
      .single();
    if (updateError) throw updateError;

    const { error: logError } = await adminClient.from("usageLogs").insert({
      userId: user.id,
      actionType: "Plan Downgraded to Free",
      creditsUsed: 0,
    });
    if (logError) throw logError;

    return Response.json({ plan: updatedPlan }, { headers: corsHeaders });
  } catch (error) {
    console.error("Stripe subscription cancellation failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Subscription cancellation failed." },
      { status: 500, headers: corsHeaders },
    );
  }
});
