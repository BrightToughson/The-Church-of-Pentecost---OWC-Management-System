-- This seed script creates the default Super Admin user.
-- It requires the pgcrypto extension to encrypt the password.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  admin_uid UUID := gen_random_uuid();
BEGIN
  -- Insert default admin user into auth.users
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, 
    role, aud, confirmation_token, email_change, email_change_token_new, recovery_token
  )
  VALUES (
    admin_uid,
    '00000000-0000-0000-0000-000000000000',
    'admin@owc.com',
    '$2b$10$HkNbaJ1NqQzABgYxyYh5AeKZy99L5AU3ZIVrk7.eacEc2u0aGnYlG',
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    NOW(),
    NOW(),
    'authenticated',
    'authenticated',
    '',
    '',
    '',
    ''
  );

  -- Insert into public.profiles
  -- The trigger `trigger_generate_custom_id` will respect this explicitly provided custom_id
  INSERT INTO public.profiles (id, custom_id, full_name, phone_number, email, role, requires_password_change)
  VALUES (
    admin_uid,
    'OWC/000001',
    'System Administrator',
    '+233000000000',
    'admin@owc.com',
    'Super Admin',
    true
  );
END $$;
