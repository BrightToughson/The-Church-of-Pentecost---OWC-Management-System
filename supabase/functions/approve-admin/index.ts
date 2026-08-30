import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ── Environment variables (set in Supabase Dashboard → Settings → Edge Functions)
// SUPABASE_URL              — auto-injected
// SUPABASE_SERVICE_ROLE_KEY — auto-injected
// RESEND_API_KEY            — add manually
// EDGE_FUNCTION_SECRET      — add manually (any random string, used to authorise calls)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-edge-secret",
};

// ── Role → department code mapping for generating admin IDs ──
const DEPT_CODE: Record<string, string> = {
  finance:     "FIN",
  welfare:     "WEL",
  protocol:    "PRT",
  media:       "MED",
  secretariat: "SEC",
  it:          "ITS",
  childrens:   "CHD",
  evangelism:  "EVG",
  facilities:  "FAC",
  leadership:  "LDR",
  mens:        "MNS",
  prayer:      "PRY",
  reports:     "RPT",
  womens:      "WMN",
  other:       "ADM",
};

function generatePassword(length = 10): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  return Array.from(
    { length },
    () => chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

function getDeptCode(reason: string): string {
  const lower = reason.toLowerCase();
  for (const [key, code] of Object.entries(DEPT_CODE)) {
    if (lower.includes(key)) return code;
  }
  return "ADM";
}

function extractDepartment(reason: string): string {
  // Try to parse "Department/Ministry: {department}\n"
  const match = reason.match(/Department\/Ministry:\s*(.*?)\n/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return "Other";
}

serve(async (req: Request) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // ── Authorise the call ────────────────────────────────────
  const secret = req.headers.get("x-edge-secret");
  if (secret !== Deno.env.get("EDGE_FUNCTION_SECRET")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { application_id, reviewer_id } = await req.json();

    if (!application_id) {
      return new Response(
        JSON.stringify({ error: "application_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Admin Supabase client (service role) ─────────────────
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // 1. Fetch the application
    const { data: app, error: appErr } = await supabase
      .from("admin_applications")
      .select("*")
      .eq("id", application_id)
      .eq("status", "pending")
      .single();

    if (appErr || !app) {
      return new Response(
        JSON.stringify({ error: "Application not found or already processed." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Determine role from department mentioned in reason
    const deptCode = getDeptCode(app.reason);
    const departmentStr = extractDepartment(app.reason);
    
    // Assign specific Admin role based on department
    let assignedRole = "Admin";
    if (departmentStr !== "Other") {
      assignedRole = `${departmentStr} Admin`;
    }

    // 3. Generate a temporary password
    const tempPassword = generatePassword();

    // 4. Create Supabase Auth user
    const { data: authData, error: authErr } =
      await supabase.auth.admin.createUser({
        email: app.email,
        password: tempPassword,
        phone: app.phone,
        email_confirm: true,
        phone_confirm: true,
        user_metadata: { full_name: app.name },
      });

    if (authErr || !authData.user) {
      // If the user already exists, surface a clear error
      if (authErr?.message?.includes("already")) {
        return new Response(
          JSON.stringify({ error: `An account with email ${app.email} already exists.` }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(authErr?.message ?? "Failed to create auth user");
    }

    const userId = authData.user.id;

    // 5. Insert into profiles (trigger auto-generates custom_id like OWC/000123)
    const { error: profileErr } = await supabase.from("profiles").insert({
      id: userId,
      full_name: app.name,
      email: app.email,
      phone_number: app.phone,
      role: assignedRole,
      requires_password_change: true,
    });

    if (profileErr) {
      // Roll back: delete the auth user so we don't have orphans
      await supabase.auth.admin.deleteUser(userId);
      throw new Error(`Profile creation failed: ${profileErr.message}`);
    }

    // 6. Fetch the generated custom_id
    const { data: profileData } = await supabase
      .from("profiles")
      .select("custom_id")
      .eq("id", userId)
      .single();

    const customId = profileData?.custom_id ?? "OWC/??????";

    // 7. Mark application as approved
    await supabase
      .from("admin_applications")
      .update({
        status: "approved",
        reviewed_by: reviewer_id ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", application_id);

    // 8. Send credentials email via Resend
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (resendKey) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "OWC Management <onboarding@resend.dev>",
          to: app.email,
          subject: "Your OWC Admin Account Has Been Approved",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
              <div style="background: #003366; padding: 24px; border-radius: 12px 12px 0 0;">
                <h1 style="color: #FFD700; margin: 0; font-size: 22px;">
                  Church of Pentecost — Oyarifa Worship Centre
                </h1>
              </div>
              <div style="background: #f9fafb; padding: 28px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #003366;">Welcome, ${app.name}! 🎉</h2>
                <p style="color: #374151;">
                  Your application for admin access has been <strong>approved</strong>.
                  Here are your login credentials:
                </p>
                <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                  <p style="margin: 4px 0;"><strong>Admin ID:</strong> <code style="color: #003366;">${customId}</code></p>
                  <p style="margin: 4px 0;"><strong>Email:</strong> <code>${app.email}</code></p>
                  <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <code style="color: #7C3AED;">${tempPassword}</code></p>
                  <p style="margin: 4px 0;"><strong>Role:</strong> ${assignedRole}</p>
                </div>
                <p style="color: #DC2626; font-size: 13px;">
                  ⚠️ You will be required to change your password on first login. 
                  Please keep these credentials safe and do not share them.
                </p>
                <p style="color: #6b7280; font-size: 12px; margin-top: 24px;">
                  Church of Pentecost — Oyarifa Worship Centre Management System
                </p>
              </div>
            </div>
          `,
        }),
      });
    }

    // 9. Log to audit_log
    await supabase.from("audit_log").insert({
      actor_id: reviewer_id ?? null,
      action: "admin_approved",
      resource_type: "admin_applications",
      resource_id: application_id,
      details: { name: app.name, role: assignedRole, custom_id: customId },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Account created for ${app.name}. Credentials sent to ${app.email}.`,
        custom_id: customId,
        role: assignedRole,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("approve-admin error:", err);
    return new Response(
      JSON.stringify({ error: err.message ?? "An unexpected error occurred." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
