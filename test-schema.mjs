import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const supabaseAnonKey = 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  const { data, error } = await supabase.from('church_members').select('*').limit(1);
  console.log('Data:', data);
  console.log('Error:', error);
  process.exit(0);
}

test();
