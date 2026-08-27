-- Remove pin_code column from profiles table as we are switching to auto-logout instead of PIN lock
ALTER TABLE public.profiles DROP COLUMN IF EXISTS pin_code;
