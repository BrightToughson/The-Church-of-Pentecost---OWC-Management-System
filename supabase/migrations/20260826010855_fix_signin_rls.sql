-- Create a secure function to look up user login details by custom_id
-- This allows unauthenticated users (like on the sign-in screen) to find their email/phone
-- so they can log in via Supabase Auth, without bypassing RLS on the entire profiles table.
CREATE OR REPLACE FUNCTION get_auth_identifiers(p_custom_id TEXT)
RETURNS TABLE (email TEXT, phone_number TEXT, requires_password_change BOOLEAN, role TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT p.email, p.phone_number, p.requires_password_change, p.role
  FROM public.profiles p
  WHERE p.custom_id = p_custom_id;
END;
$$;

-- Grant execute permission to anon and authenticated roles
GRANT EXECUTE ON FUNCTION get_auth_identifiers(TEXT) TO anon, authenticated;
