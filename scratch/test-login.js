const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testLogin() {
  const { data, error } = await supabase.auth.signUp({
    email: 'admin@owc.com',
    password: 'OWC/000111'
  });
  
  if (error) {
    console.error("SignUp failed:", error.message);
  } else {
    console.log("SignUp success! User ID:", data.user.id);
  }
}

testLogin();
