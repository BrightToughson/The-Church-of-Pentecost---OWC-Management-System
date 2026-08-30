import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const supabaseAnonKey = 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  const { data: d1, error: e1 } = await supabase.from('church_members').select('first_name').limit(1);
  console.log('first_name Error:', e1);
  
  const { data: d2, error: e2 } = await supabase.from('church_members').select('full_name').limit(1);
  console.log('full_name Error:', e2);
  
  process.exit(0);
}

test();
