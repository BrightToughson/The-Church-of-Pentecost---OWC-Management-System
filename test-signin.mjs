import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vilbfpuxyjztmjipvmeh.supabase.co';
const supabaseAnonKey = 'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'finance@owc.com',
      password: 'Qwerty!1'
    });
    console.log('SignIn Data:', data);
    console.log('SignIn Error:', error);
  } catch (err) {
    console.error('Caught error:', err);
  }
  process.exit(0);
}

test();
