const { createClient } = require('@supabase/supabase-js');



const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function updatePassword() {
  const { data: users, error: listError } = await supabase.auth.admin.listUsers();
  
  if (listError) {
    console.error("Error listing users:", listError);
    return;
  }
  
  const adminUser = users.users.find(u => u.email === 'admin@owc.com');
  
  if (!adminUser) {
    console.error("Admin user not found in auth.users!");
    return;
  }

  console.log(`Found admin user: ${adminUser.id}. Updating password...`);
  
  const { data, error } = await supabase.auth.admin.updateUserById(
    adminUser.id,
    { password: 'OWC/000111' }
  );

  if (error) {
    console.error("Error updating password:", error);
  } else {
    console.log("Successfully updated password to OWC/000111");
  }
}

updatePassword();
