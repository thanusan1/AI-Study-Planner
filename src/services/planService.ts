import { jsPDF } from "jspdf";
import { supabase } from "../lib/supabase";

type PlanDatabaseRow = Omit<UserPlan, "$id"> & {
  id: string;
  trialUsed: boolean;
};

function mapPlan(row: PlanDatabaseRow): UserPlan {
  return {
    $id: row.id,
    userId: row.userId,
    plan: row.plan,
    status: row.status,
    aiCredits: row.aiCredits,
    maxCredits: row.maxCredits,
    renewalDate: row.renewalDate,
    billingCycle: row.billingCycle,
  };
}

export interface UserPlan {
  $id?: string;
  userId: string;
  plan: "free" | "pro" | "premium";
  status: "active" | "trial" | "cancelled" | "expired" | "past_due";
  aiCredits: number;
  maxCredits: number;
  renewalDate: string;
  billingCycle: "monthly" | "yearly";
}

export interface UsageLog {
  id: string;
  userId: string;
  actionType: string;
  creditsUsed: number;
  timestamp: string;
}

export interface Invoice {
  invoiceId: string;
  userId: string;
  date: string;
  amount: string;
  planName: string;
  cycle: string;
}

class PlanService {
  // ========== GET USER PLAN (DB BACKED) ==========
  async getUserPlan(userId: string): Promise<UserPlan> {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!authData.user || authData.user.id !== userId) {
      throw new Error("Cannot load a plan for a different authenticated user.");
    }

    const { data, error } = await supabase.rpc("get_or_create_user_plan");
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("Supabase did not return a user plan.");
    return mapPlan(row as PlanDatabaseRow);
  }

  // ========== SECURE CREDIT DEDUCTION ENGINE ==========
  async deductCredits(userId: string, actionType: string, credits: number): Promise<UserPlan> {
    if (!Number.isInteger(credits) || credits <= 0) {
      throw new Error("Credits to deduct must be a positive integer.");
    }
    await this.assertCurrentUser(userId);
    const { data, error } = await supabase.rpc("deduct_ai_credits", {
      credits_to_deduct: credits,
      action_type: actionType,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("Supabase did not return the updated plan.");
    return mapPlan(row as PlanDatabaseRow);
  }

  // ========== CREATE REAL STRIPE CHECKOUT SESSION ==========
  async createStripeCheckoutSession(
    userId: string,
    plan: "pro",
    cycle: "monthly" | "yearly"
  ): Promise<string> {
    try {
      await this.assertCurrentUser(userId);
      const { data, error } = await supabase.functions.invoke("stripe-checkout", {
        body: { plan, cycle },
      });
      if (error) throw error;
      if (typeof data?.url !== "string") {
        throw new Error("The Stripe checkout function returned no checkout URL.");
      }
      return data.url;
    } catch (error) {
      console.error("Error creating Stripe checkout session:", error);
      throw error;
    }
  }

  async activatePremium(userId: string): Promise<UserPlan> {
    await this.assertCurrentUser(userId);
    const { data, error } = await supabase.rpc("activate_premium_plan");
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("Supabase did not return the activated Premium plan.");
    const plan = mapPlan(row as PlanDatabaseRow);
    window.dispatchEvent(new CustomEvent("studyPlanChanged", { detail: plan }));
    return plan;
  }

  // ========== DOWNGRADE TO FREE ==========
  async downgradeToFree(userId: string): Promise<UserPlan> {
    await this.assertCurrentUser(userId);
    const { data, error } = await supabase.functions.invoke("stripe-cancel");
    if (error) throw error;
    const row = data?.plan as PlanDatabaseRow | undefined;
    if (!row) throw new Error("Supabase did not return the downgraded plan.");
    const plan = mapPlan(row as PlanDatabaseRow);
    window.dispatchEvent(new CustomEvent("studyPlanChanged", { detail: plan }));
    return plan;
  }

  // ========== ACTIVE PRO TRIAL ==========
  async activateTrial(userId: string): Promise<UserPlan> {
    await this.assertCurrentUser(userId);
    const { data, error } = await supabase.rpc("activate_user_trial");
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("Supabase did not return the trial plan.");
    const plan = mapPlan(row as PlanDatabaseRow);
    window.dispatchEvent(new CustomEvent("studyPlanChanged", { detail: plan }));
    return plan;
  }

  private async assertCurrentUser(userId: string): Promise<void> {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user || data.user.id !== userId) {
      throw new Error("Cannot change a plan for a different authenticated user.");
    }
  }

  // ========== USAGE LOG LEDGER ==========
  async getUsageLogs(userId: string): Promise<UsageLog[]> {
    const { data, error } = await supabase
      .from("usageLogs")
      .select("*")
      .eq("userId", userId)
      .order("timestamp", { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.userId,
      actionType: row.actionType,
      creditsUsed: row.creditsUsed,
      timestamp: row.timestamp,
    }));
  }

  // ========== BILLING HISTORY & RECEIPT GENERATOR ==========
  async getInvoices(userId: string): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from("billingHistory")
      .select("*")
      .eq("userId", userId)
      .order("date", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => ({
      invoiceId: row.invoiceId,
      userId: row.userId,
      date: row.date,
      amount: row.amount,
      planName: row.planName,
      cycle: row.cycle,
    }));
  }

  // ========== PDF RECEIPT GENERATOR ==========
  async downloadInvoicePDF(invoice: Invoice, userName: string, userEmail: string): Promise<void> {
    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      
      // Receipt Styling
      const purple = { r: 99, g: 102, b: 241 };
      const dark = { r: 17, g: 24, b: 39 };
      const gray = { r: 107, g: 114, b: 128 };
      const border = { r: 229, g: 231, b: 235 };

      // Top Header band
      doc.setFillColor(purple.r, purple.g, purple.b);
      doc.rect(0, 0, 210, 40, "F");

      // App Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(255, 255, 255);
      doc.text("ZicZo AI", 20, 26);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(220, 225, 255);
      doc.text("Your Personal AI Learning Workspace", 20, 32);

      // Invoice Text right side
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(255, 255, 255);
      doc.text("RECEIPT / INVOICE", 190, 26, { align: "right" });

      // Invoice info block (Left)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(dark.r, dark.g, dark.b);
      doc.text("BILLED TO:", 20, 60);
      doc.setFont("helvetica", "bold");
      doc.text(userName, 20, 66);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(gray.r, gray.g, gray.b);
      doc.text(userEmail, 20, 72);

      // Billed from (Right)
      doc.setTextColor(dark.r, dark.g, dark.b);
      doc.text("ISSUED BY:", 130, 60);
      doc.setFont("helvetica", "bold");
      doc.text("ZicZo AI billing", 130, 66);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(gray.r, gray.g, gray.b);
      doc.text("billing@studyplanner.app", 130, 72);

      // Metadata summary
      doc.setDrawColor(border.r, border.g, border.b);
      doc.setLineWidth(0.3);
      doc.line(20, 85, 190, 85);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(gray.r, gray.g, gray.b);
      doc.text(`Invoice ID: ${invoice.invoiceId}`, 20, 93);
      doc.text(`Billing Date: ${invoice.date}`, 85, 93);
      doc.text("Status: PAID (SECURE STRIPE)", 140, 93);

      doc.line(20, 100, 190, 100);

      // Invoice Item Table Header
      doc.setFillColor(249, 250, 251);
      doc.rect(20, 110, 170, 8, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(dark.r, dark.g, dark.b);
      doc.text("Item Details", 24, 115);
      doc.text("Cycle", 100, 115);
      doc.text("Amount (LKR)", 186, 115, { align: "right" });

      // Table line
      doc.line(20, 118, 190, 118);

      // Invoice Item Row
      doc.setFont("helvetica", "normal");
      doc.text(`ZicZo AI subscription - ${invoice.planName} Tier`, 24, 126);
      doc.text(invoice.cycle, 100, 126);
      doc.setFont("helvetica", "bold");
      doc.text(invoice.amount, 186, 126, { align: "right" });

      doc.line(20, 132, 190, 132);

      // Total Section
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Total Paid", 130, 145);
      doc.setFontSize(12);
      doc.setTextColor(purple.r, purple.g, purple.b);
      doc.text(invoice.amount, 186, 145, { align: "right" });

      // Footer
      doc.line(20, 160, 190, 160);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(gray.r, gray.g, gray.b);
      doc.text("Thank you for choosing ZicZo AI for your learning!", 105, 170, { align: "center" });
      doc.text("This receipt was generated securely via Stripe Checkout Integration protocols.", 105, 175, { align: "center" });

      // Save PDF
      doc.save(`Invoice-${invoice.invoiceId}.pdf`);
    } catch (err) {
      console.error("Failed to generate receipt PDF:", err);
      throw err;
    }
  }

}

export default new PlanService();
