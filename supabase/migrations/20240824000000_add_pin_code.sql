-- Add pin_code column to profiles table for the auto-lock feature
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pin_code TEXT;
