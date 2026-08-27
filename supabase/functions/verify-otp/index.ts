import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-edge-secret",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { identifier, code } = await req.json();

    if (!identifier || !code) {
      return new Response(JSON.stringify({ error: "Identifier (email/phone) and code are required" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SERVICE_ROLE_KEY")!
    );

    // Find the latest OTP for this identifier
    const { data: otpRecords, error } = await supabase
      .from("otps")
      .select("*")
      .eq("identifier", identifier)
      .eq("code", code)
      .eq("verified", false)
      .gte("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    if (error || !otpRecords || otpRecords.length === 0) {
      return new Response(JSON.stringify({ error: "Invalid or expired verification code." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Mark as verified
    await supabase
      .from("otps")
      .update({ verified: true })
      .eq("id", otpRecords[0].id);

    return new Response(JSON.stringify({ success: true, message: "Code verified successfully" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err: any) {
    console.error("verify-otp error:", err);
    return new Response(JSON.stringify({ error: err.message ?? "An unexpected error occurred." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  }
});
