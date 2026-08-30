import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, chatId } = await req.json();

    if (!message || !chatId) {
      return new Response(JSON.stringify({ error: "Missing message or chatId" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    
    // Create client using the auth header from the request so we enforce RLS
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get('Authorization')! } }
    });

    // 2. Fetch recent financial transactions for context
    const { data: transactions, error: txError } = await supabase
      .from('finance_transactions')
      .select('*')
      .order('transaction_date', { ascending: false })
      .limit(500);

    if (txError) throw txError;

    // Fetch past chat history for context
    const { data: messages, error: msgError } = await supabase
      .from('finance_ai_messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true })
      .limit(20);

    if (msgError) throw msgError;

    // 3. Prepare the Gemini Prompt
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
       throw new Error("Missing GEMINI_API_KEY");
    }

    const systemInstruction = `You are the Chief Financial Assistant for Oyarifa Worship Centre (OWC). 
You help the accountant by analyzing the ledger and generating professional financial statements.
Always format your responses in beautiful Markdown (using bolding, tables, and bullet points where appropriate).

Here is the current ledger data (recent transactions):
${JSON.stringify(transactions)}

Here is the recent conversation history:
${JSON.stringify(messages.map(m => ({ role: m.role, content: m.content })))}
`;

    const requestBody = {
      contents: [{
        role: "user",
        parts: [{ text: message }]
      }],
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      }
    };

    // 4. Call Google Gemini API
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const aiData = await response.json();

    if (!response.ok) {
        console.error("Gemini API Error:", aiData);
        throw new Error(aiData.error?.message || "Failed to generate AI response");
    }

    const reply = aiData.candidates[0].content.parts[0].text;

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
})
