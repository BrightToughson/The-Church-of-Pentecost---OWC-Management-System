import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// This is a Supabase Edge Function that should be scheduled via pg_cron
// to run on the 1st of every month.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Fetch all admins who need reports
    const { data: admins, error: adminError } = await supabaseClient
      .from('profiles')
      .select('id, full_name, email, role');

    if (adminError) throw adminError;

    // 2. Fetch the past month's data (mock logic)
    const today = new Date();
    const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString();
    const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0).toISOString();

    // In a real app, you would fetch data from your 'members', 'attendance', or 'finance' tables
    // e.g., const { data: finances } = await supabaseClient.from('finances').select('*').gte('date', firstDayLastMonth)...

    for (const admin of admins) {
      if (!admin.email) continue;

      // 3. Generate Report (e.g., CSV string or PDF generation logic)
      const reportContent = `Monthly Report for ${admin.full_name}\nPeriod: ${firstDayLastMonth} to ${lastDayLastMonth}\n\nMetrics summary...`;

      // 4. Send Email via Resend API (or other provider)
      const resendApiKey = Deno.env.get('RESEND_API_KEY');
      if (resendApiKey) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'reports@owc-management.com',
            to: admin.email,
            subject: `OWC Monthly Report - ${new Date().toLocaleString('default', { month: 'long' })}`,
            text: reportContent,
          })
        });
      }
      
      // 5. Create in-app notification
      await supabaseClient.from('notifications').insert([{
        user_id: admin.id,
        title: 'Monthly Report Generated',
        body: 'Your monthly report has been generated and sent to your email.',
        type: 'report'
      }]);
    }

    return new Response(JSON.stringify({ success: true, message: 'Reports generated and emailed.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
