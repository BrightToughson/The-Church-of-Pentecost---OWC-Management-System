import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function test() {
  console.log("Fetching a valid chat id...");
  const { data: chats, error: chatErr } = await supabase.from('finance_ai_chats').select('id').limit(1);
  if (chatErr || !chats || chats.length === 0) {
    console.error("No chat found or error:", chatErr);
    return;
  }
  
  const chatId = chats[0].id;
  console.log("Using chat id:", chatId);
  
  // Note: Since this edge function uses Authorization header, calling it anonymously (without login) might fail on RLS.
  // But let's see what error it returns.
  const { data, error } = await supabase.functions.invoke('finance-ai', {
    body: { message: "Hello", chatId: chatId }
  });

  console.log("Data:", data);
  if (error) {
    console.error("Error Name:", error.name);
    console.error("Error Message:", error.message);
    if (error.context) {
      console.error("Error Context:", await error.context.text());
    }
  }
}

test();
