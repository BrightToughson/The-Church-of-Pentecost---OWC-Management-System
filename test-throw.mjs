import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const supabaseAnonKey = 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  try {
    const res = await supabase.rpc('get_auth_identifiers', { p_custom_id: 'NONEXISTENT' }).single();
    console.log('Result:', res);
  } catch (err) {
    console.error('THROWN:', err);
  }
  process.exit(0);
}

test();
