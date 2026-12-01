import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const requiredEnv = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required server environment variable: ${name}`);
  return value;
};

const planLimits = { pro: 500, premium: 3000 } as const;
const planNames = { pro: "Scholar Pro", premium: "Elite Premium" } as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  try {
    const signature = request.headers.get("stripe-signature");
    if (!signature) {
      return Response.json({ error: "Missing Stripe signature." }, { status: 400 });
    }

    const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));
    const event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      signature,
      requiredEnv("STRIPE_WEBHOOK_SECRET"),
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );

    const supabase = createClient(
      requiredEnv("SUPABASE_URL"),
      requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata?.userId;
      if (!userId || !uuidPattern.test(userId)) {
        throw new Error("Subscription metadata is invalid.");
      }

      const { data: updatedPlan, error: planError } = await supabase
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
        .eq("userId", userId)
        .eq("stripeSubscriptionId", subscription.id)
        .select("*")
        .maybeSingle();
      if (planError) throw planError;

      if (updatedPlan) {
        const { error: logError } = await supabase.from("usageLogs").insert({
          userId,
          actionType: "Stripe Subscription Cancelled",
          creditsUsed: 0,
        });
        if (logError) throw logError;
      }

      return Response.json({ received: true });
    }

    if (
      event.type !== "checkout.session.completed" &&
      event.type !== "checkout.session.async_payment_succeeded"
    ) {
      return Response.json({ received: true });
    }

    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "unpaid") {
      return Response.json({ received: true });
    }

    const userId = session.metadata?.userId;
    const plan = session.metadata?.plan;
    const cycle = session.metadata?.cycle;
    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;
    if (
      session.mode !== "subscription" ||
      !userId ||
      !uuidPattern.test(userId) ||
      !subscriptionId ||
      (plan !== "pro" && plan !== "premium") ||
      (cycle !== "monthly" && cycle !== "yearly")
    ) {
      throw new Error("Checkout session metadata is invalid.");
    }

    const renewalDate = new Date();
    if (cycle === "monthly") renewalDate.setMonth(renewalDate.getMonth() + 1);
    else renewalDate.setFullYear(renewalDate.getFullYear() + 1);

    const { error: planError } = await supabase.from("userPlans").upsert(
      {
        userId,
        plan,
        status: "active",
        aiCredits: planLimits[plan],
        maxCredits: planLimits[plan],
        renewalDate: renewalDate.toISOString(),
        billingCycle: cycle,
        trialUsed: true,
        stripeSubscriptionId: subscriptionId,
      },
      { onConflict: "userId" },
    );
    if (planError) throw planError;

    const currency = session.currency?.toUpperCase() ?? "USD";
    const amount =
      typeof session.amount_total === "number"
        ? new Intl.NumberFormat("en", { style: "currency", currency }).format(
            session.amount_total / 100,
          )
        : "";
    const { error: invoiceError } = await supabase.from("billingHistory").upsert(
      {
        invoiceId: session.id,
        stripeCheckoutSessionId: session.id,
        userId,
        date: new Date().toISOString(),
        amount,
        planName: planNames[plan],
        cycle: cycle === "monthly" ? "Monthly" : "Yearly",
      },
      { onConflict: "stripeCheckoutSessionId" },
    );
    if (invoiceError) throw invoiceError;

    return Response.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Webhook processing failed." },
      { status: 400 },
    );
  }
});
