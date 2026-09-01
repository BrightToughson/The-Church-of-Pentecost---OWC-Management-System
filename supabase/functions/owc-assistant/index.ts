import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, chatId, departmentRole } = await req.json();

    if (!message || !chatId) {
      return new Response(JSON.stringify({ error: "Missing message or chatId" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get('Authorization')! } }
    });

    let extraContext = '';
    let systemInstruction = `You are the Global Assistant for Oyarifa Worship Centre (OWC). 
You help administrators manage the church effectively. 
Always format your responses in beautiful Markdown (using bolding, tables, and bullet points where appropriate).`;

    // Dynamic Context Switching & Parallel Fetching
    let transactionsPromise = Promise.resolve({ data: [] as any[] });
    
    if (departmentRole?.includes('Finance')) {
      transactionsPromise = supabase
        .from('finance_transactions')
        .select('*')
        .order('transaction_date', { ascending: false })
        .limit(50);
      
      systemInstruction = `You are the Chief Financial Assistant for Oyarifa Worship Centre (OWC). 
You help the accountant by analyzing the ledger and generating professional financial statements. 
Always format your responses in beautiful Markdown.`;
    } else if (departmentRole?.includes('Youth')) {
      systemInstruction = `You are the Youth Ministry Assistant for Oyarifa Worship Centre (OWC). 
You help the Youth Pastor and administrators manage youth events, welfare, and spiritual growth.
Always format your responses in beautiful Markdown.`;
    } else if (departmentRole?.includes('Welfare')) {
      transactionsPromise = supabase
        .from('welfare_applications')
        .select('id, full_name, reason_for_help, status, created_at')
        .order('created_at', { ascending: false })
        .limit(20);
        
      systemInstruction = `You are the Welfare Department Assistant for Oyarifa Worship Centre (OWC). 
You help the Welfare officers manage member assistance applications, evaluate needs, and monitor financial requests sent to finance.
Always format your responses in beautiful Markdown.`;
    }

    // Fetch past chat history concurrently
    let messagesPromise = supabase
      .from('owc_ai_messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true })
      .limit(20);

    const [messagesRes, transactionsRes] = await Promise.all([messagesPromise, transactionsPromise]);
    
    if (messagesRes.error) throw messagesRes.error;
    const messages = messagesRes.data || [];
    
    if (departmentRole?.includes('Finance') && transactionsRes.data?.length) {
      extraContext = `\n\nHere is the recent financial ledger data:\n${JSON.stringify(transactionsRes.data)}`;
    } else if (departmentRole?.includes('Welfare') && transactionsRes.data?.length) {
      extraContext = `\n\nHere are the recent welfare applications:\n${JSON.stringify(transactionsRes.data)}`;
    }

    const fullInstruction = systemInstruction + extraContext + 
      `\n\nHere is the recent conversation history:\n${JSON.stringify(messages.map(m => ({ role: m.role, content: m.content })))}`;

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) throw new Error("Missing GEMINI_API_KEY");

    const requestBody = {
      contents: [{
        role: "user",
        parts: [{ text: message }]
      }],
      systemInstruction: {
        parts: [{ text: fullInstruction }]
      }
    };

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:streamGenerateContent?alt=sse&key=${geminiApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API Error:", errorText);
      throw new Error("Failed to generate AI response");
    }

    return new Response(response.body, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      },
    });

  } catch (error: any) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
})
