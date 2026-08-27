import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-edge-secret",
};

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, phone, name, method = 'sms' } = await req.json();

    // Validate required fields based on method
    if (method === 'email' && !email) {
      return new Response(JSON.stringify({ error: "Email is required for email OTP" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (method !== 'email' && !phone) {
      return new Response(JSON.stringify({ error: "Phone number is required for SMS OTP" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SERVICE_ROLE_KEY")!
    );

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Determine the identifier based on the method
    const identifier = method === 'email' ? email : phone;

    // Save to DB
    const { error: dbError } = await supabase.from("otps").insert({
      identifier: identifier,
      code: otp,
      expires_at: expiresAt.toISOString(),
    });

    if (dbError) {
      throw new Error("Failed to save OTP: " + dbError.message);
    }

    if (method === 'email') {
      // Send email via Resend
      const resendKey = Deno.env.get("RESEND_API_KEY");
      if (resendKey) {
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "OWC Management <onboarding@resend.dev>",
            to: email,
            subject: "Your Verification Code - OWC Management",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #333;">
                <h2 style="color: #003366;">Verification Code</h2>
                <p>Hello ${name ? name : "there"},</p>
                <p>Your verification code is: <strong><span style="font-size: 24px; color: #003366;">${otp}</span></strong></p>
                <p>This code will expire in 10 minutes.</p>
                <p>If you did not request this code, you can safely ignore this email.</p>
                <br/>
                <p style="color: #888; font-size: 12px;">Church of Pentecost — Oyarifa Worship Centre</p>
              </div>
            `,
          }),
        });

        if (!emailResponse.ok) {
          const errorData = await emailResponse.json();
          throw new Error("Failed to send email: " + (errorData.message || JSON.stringify(errorData)));
        }
      } else {
        console.warn("RESEND_API_KEY is missing. OTP was generated but not sent via email.");
      }
    } else {
      // Send SMS (Placeholder for real SMS provider like Arkesel/Hubtel)
      // Since Resend doesn't do SMS, we mock it here until a real API is integrated.
      console.log(`[MOCK SMS] Sending OTP ${otp} to +233${phone}`);
      // In a real scenario, you would fetch() the SMS provider API here.
    }

    return new Response(JSON.stringify({ success: true, message: `OTP sent successfully via ${method}` }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err: any) {
    console.error("send-otp error:", err);
    return new Response(JSON.stringify({ error: err.message ?? "An unexpected error occurred." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  }
});
