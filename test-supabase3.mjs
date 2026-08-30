import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const supabaseAnonKey = 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  try {
    const { data, error } = await supabase.rpc('get_auth_identifiers', { p_custom_id: 'OWC/813208' }).single();
    console.log('Data with single():', data);
    console.log('Error with single():', error);
  } catch (err) {
    console.error('Caught error:', err);
  }
  process.exit(0);
}

test();
