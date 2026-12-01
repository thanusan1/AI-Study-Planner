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
    const supabase = createClient(
      requiredEnv("SUPABASE_URL"),
      requiredEnv("SUPABASE_ANON_KEY"),
      { global: { headers: { authorization } } },
    );
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return Response.json({ error: "Authentication required." }, { status: 401, headers: corsHeaders });
    }

    const { data: currentPlan, error: planError } = await supabase
      .from("userPlans")
      .select("stripeSubscriptionId")
      .eq("userId", user.id)
      .maybeSingle();
    if (planError) throw planError;
    if (currentPlan?.stripeSubscriptionId) {
      return Response.json(
        { error: "An active Stripe subscription already exists for this account." },
        { status: 409, headers: corsHeaders },
      );
    }

    let body: { plan?: unknown; cycle?: unknown };
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid request body." }, { status: 400, headers: corsHeaders });
    }

    if (
      (body.plan !== "pro" && body.plan !== "premium") ||
      (body.cycle !== "monthly" && body.cycle !== "yearly")
    ) {
      return Response.json({ error: "Invalid plan or billing cycle." }, { status: 400, headers: corsHeaders });
    }

    const priceEnv = `STRIPE_${body.plan.toUpperCase()}_${body.cycle.toUpperCase()}_PRICE_ID`;
    const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: requiredEnv(priceEnv), quantity: 1 }],
      client_reference_id: user.id,
      metadata: { userId: user.id, plan: body.plan, cycle: body.cycle },
      subscription_data: {
        metadata: { userId: user.id, plan: body.plan, cycle: body.cycle },
      },
      success_url: `${appBaseUrl}/?checkout=success`,
      cancel_url: `${appBaseUrl}/?checkout=cancelled`,
    });

    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    return Response.json({ url: session.url }, { headers: corsHeaders });
  } catch (error) {
    console.error("Stripe checkout failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Stripe checkout failed." },
      { status: 500, headers: corsHeaders },
    );
  }
});
