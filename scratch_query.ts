import { supabase } from './lib/supabase.ts';

async function checkReplyId() {
  const { data, error } = await supabase
    .from('shared_files')
    .select('id, message, reply_to_id')
    .order('created_at', { ascending: false })
    .limit(5);
    
  console.log('Recent messages:', data);
  if (error) console.error('Error:', error);
}

checkReplyId();
