const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://vilbfpuxyjztmjipvmeh.supabase.co',
  'sb_publishable_b8WkAnqT7545FBTlANNv4g_dejrqROm'
);

async function createAdmin() {
  console.log('Signing up user...');
  const { data, error } = await supabase.auth.signUp({
    email: 'busyworkservice@gmail.com',
    password: 'admin1234',
  });

  if (error) {
    console.error('Error signing up:', error.message);
    return;
  }

  console.log('User signed up successfully. UID:', data.user.id);
  
  console.log('Updating profile to Super Admin...');
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ role: 'Super Admin' })
    .eq('id', data.user.id);

  if (profileError) {
    console.error('Error updating profile role:', profileError.message);
  } else {
    console.log('Successfully made user a Super Admin!');
  }
}

createAdmin();
