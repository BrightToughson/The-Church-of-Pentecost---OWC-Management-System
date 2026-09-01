-- Add short_code column to welfare_applications
ALTER TABLE public.welfare_applications ADD COLUMN IF NOT EXISTS short_code TEXT;
